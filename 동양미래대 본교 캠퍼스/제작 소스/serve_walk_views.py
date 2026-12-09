"""Serve the local campus and keep one portable JSON file per saved walk view."""

import argparse
import base64
import binascii
from datetime import datetime, timezone
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import re
import socket
import sys
import tempfile
import threading
from urllib.parse import parse_qs, quote, urlsplit
from urllib.request import urlopen
import uuid
import webbrowser


CAMPUS = "동양미래대 본교 캠퍼스"
VIEWS = "동그래 저장 시점"
ENDPOINT = "/api/walk-views"
SERVICE = {"service": "donggrae-walk-views", "version": 1}
FORMAT = "donggrae-walk-views"
MAX_BYTES = 6 * 1024 * 1024
JPEG_PREFIX = "data:image/jpeg;base64,"


def compact_date(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("시간대가 있는 저장 시각이 필요합니다.")
    utc = stamp.astimezone(timezone.utc)
    return utc.strftime("%Y%m%dT%H%M%S") + f"{utc.microsecond // 1000:03d}Z"


def check_pose(value, depth=0):
    if depth > 20:
        raise ValueError("시점 데이터가 너무 깊습니다.")
    if isinstance(value, dict):
        if len(value) > 256:
            raise ValueError("시점 항목이 너무 많습니다.")
        for item in value.values():
            check_pose(item, depth + 1)
    elif isinstance(value, list):
        if len(value) > 1024:
            raise ValueError("시점 배열이 너무 큽니다.")
        for item in value:
            check_pose(item, depth + 1)
    elif isinstance(value, str) and len(value) > 4096:
        raise ValueError("시점 설명이 너무 깁니다.")
    elif isinstance(value, (float, int)) and not math.isfinite(value):
        raise ValueError("좌표에는 유한한 수가 필요합니다.")


def vector(value, keys):
    return isinstance(value, dict) and all(type(value.get(k)) in (int, float)
                                           and math.isfinite(value[k]) for k in keys)


def jpeg_frame(data):
    if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
        return False
    i, has_size = 2, False
    while i + 4 < len(data) and data[i] == 255:
        while i < len(data) and data[i] == 255:
            i += 1
        if i + 3 > len(data):
            return False
        marker = data[i]
        size = int.from_bytes(data[i + 1:i + 3], "big")
        if size < 2 or i + 1 + size > len(data) - 2:
            return False
        if marker in (0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf):
            has_size = size >= 8 and all(int.from_bytes(data[j:j + 2], "big") for j in (i + 4, i + 6))
        if marker == 0xda:
            return has_size and size >= 6 and i + 1 + size < len(data) - 2
        i += size + 1
    return False


def validate(record):
    if not isinstance(record, dict):
        raise ValueError("저장 기록이 필요합니다.")
    key, created = record.get("id"), record.get("createdAt")
    if not isinstance(key, str) or str(uuid.UUID(key)) != key:
        raise ValueError("시점 ID가 올바르지 않습니다.")
    if not isinstance(created, str) or len(created) > 48:
        raise ValueError("저장 시각이 올바르지 않습니다.")
    compact_date(created)
    pose = record.get("pose")
    if (not isinstance(pose, dict) or type(pose.get("schemaVersion")) is not int or pose["schemaVersion"] != 1
            or not all(isinstance(pose.get(k), str) and pose[k] for k in ("area", "label"))
            or pose.get("mode") not in ("first", "third") or not vector(pose.get("feet"), "xyz")):
        raise ValueError("카메라 시점이 필요합니다.")
    check_pose(pose)
    camera = pose.get("camera")
    if (not isinstance(camera, dict) or not vector(camera.get("position"), "xyz")
            or not vector(camera.get("direction"), "xyz") or not vector(camera, ("fov", "aspect"))
            or not 0 < camera["fov"] < 180 or camera["aspect"] <= 0
            or not any(camera["direction"][key] for key in "xyz")):
        raise ValueError("카메라 위치와 방향을 확인해 주세요.")
    target = pose.get("target")
    if target is not None and (not isinstance(target, dict) or not vector(target.get("world"), "xyz")):
        raise ValueError("화면 가운데 지점의 좌표가 필요합니다.")
    for name in ("modelSha256", "viewerSha256"):
        digest = record.get(name)
        if digest is not None and not (isinstance(digest, str) and re.fullmatch("[0-9a-fA-F]{64}", digest)):
            raise ValueError("파일 서명이 올바르지 않습니다.")
    image = record.get("screenshot")
    if not isinstance(image, str) or not image.startswith(JPEG_PREFIX):
        raise ValueError("JPEG 화면 캡처가 필요합니다.")
    try:
        jpeg = base64.b64decode(image[len(JPEG_PREFIX):], validate=True)
    except (ValueError, binascii.Error) as exc:
        raise ValueError("화면 캡처를 읽을 수 없습니다.") from exc
    if not jpeg_frame(jpeg):
        raise ValueError("화면 캡처가 JPEG 형식이 아닙니다.")


def read_record(path):
    if path.stat().st_size > MAX_BYTES + 1024:
        raise ValueError("저장 파일이 너무 큽니다.")
    package = json.loads(path.read_bytes())
    if not isinstance(package, dict) or package.get("format") != FORMAT or package.get("version") != 1:
        raise ValueError("저장 파일 형식이 다릅니다.")
    rows = package.get("records")
    if not isinstance(rows, list) or len(rows) != 1:
        raise ValueError("장면 파일마다 기록 하나가 필요합니다.")
    validate(rows[0])
    return rows[0]


class CampusServer(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"

    def server_bind(self):
        if os.name == "nt":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def __init__(self, root, port):
        self.root = root.resolve()
        self.folder = self.root / CAMPUS / VIEWS
        self.store_lock = threading.Lock()
        self.project_id = hashlib.sha256(os.fsencode(self.root)).hexdigest()
        super().__init__(("127.0.0.1", port), CampusHandler)

    def save(self, record):
        key = record["id"]
        with self.store_lock:
            if not self.folder.resolve().is_relative_to(self.root):
                raise OSError("시점 저장 폴더가 프로젝트 밖입니다.")
            self.folder.mkdir(parents=True, exist_ok=True)
            previous = next(self.folder.glob(f"*-{key}.json"), None)
            if previous is not None:
                if read_record(previous) == record:
                    return False
                raise FileExistsError("같은 ID의 다른 기록이 이미 있습니다.")
            name = f"{compact_date(record['createdAt'])}-{key}.json"
            package = {"format": FORMAT, "version": 1, "records": [record]}
            temp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=self.folder,
                                               prefix=".saving-", suffix=".tmp", delete=False)
            stage = Path(temp.name)
            try:
                with temp as handle:
                    json.dump(package, handle, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
                    handle.flush()
                    os.fsync(handle.fileno())
                os.replace(stage, self.folder / name)
            finally:
                stage.unlink(missing_ok=True)
            return True

    def records(self):
        result = []
        for path in sorted(self.folder.glob("*.json"), reverse=True):
            if path.is_symlink() or not path.resolve().is_relative_to(self.root):
                continue
            try:
                result.append(read_record(path))
            except (OSError, ValueError, OverflowError, RecursionError):
                continue
        return result


class CampusHandler(SimpleHTTPRequestHandler):
    def __init__(self, request, address, server):
        super().__init__(request, address, server, directory=str(server.root))

    def log_message(self, message, *args):
        if sys.stderr is not None:
            super().log_message(message, *args)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        super().end_headers()

    def json_result(self, code, **fields):
        body = json.dumps({**SERVICE, **fields}, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def parse_request(self):
        if not super().parse_request():
            return False
        port = self.server.server_port
        permitted = {f"127.0.0.1:{port}", f"localhost:{port}"}
        if port == 80:
            permitted.update(("127.0.0.1", "localhost"))
        if self.headers.get("Host", "").lower() not in permitted:
            self.send_error(403)
            return False
        return True

    def same_origin(self, required):
        origin = self.headers.get("Origin")
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            return False
        return (origin is None and not required) or origin == "http://" + self.headers["Host"].lower()

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(self.server.root) or path.is_relative_to(self.server.folder.resolve()):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def do_GET(self):
        route = urlsplit(self.path)
        if route.path != ENDPOINT:
            return super().do_GET()
        if not self.same_origin(required=False):
            return self.json_result(403, error="같은 산책 화면에서만 읽을 수 있습니다.")
        if parse_qs(route.query).get("status") == ["1"]:
            return self.json_result(200, project=self.server.project_id)
        try:
            return self.json_result(200, records=self.server.records())
        except OSError:
            return self.json_result(500, error="저장 폴더를 읽을 수 없습니다.")

    def do_POST(self):
        if urlsplit(self.path).path != ENDPOINT:
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.json_result(411, error="파일 크기가 필요합니다.")
        if not 0 < size <= MAX_BYTES:
            return self.json_result(413, error="허용 범위를 벗어난 파일 크기입니다.")
        # Consume bounded request bodies before replying. Closing a Windows
        # socket with pending input can discard the response with a TCP reset.
        self.connection.settimeout(15)
        try:
            raw = self.rfile.read(size)
        except TimeoutError:
            return self.json_result(408, error="저장 파일 수신 시간이 초과됐습니다.")
        if not self.same_origin(required=True):
            return self.json_result(403, error="같은 산책 화면에서만 저장할 수 있습니다.")
        if self.headers.get_content_type() != "application/json":
            return self.json_result(415, error="JSON 파일이 필요합니다.")
        try:
            if len(raw) != size:
                raise ValueError("저장 파일을 끝까지 받지 못했습니다.")
            record = json.loads(raw.decode("utf-8"), parse_constant=reject_constant)
            validate(record)
            created = self.server.save(record)
        except FileExistsError as err:
            return self.json_result(409, error=str(err))
        except (TypeError, ValueError, OverflowError, RecursionError):
            return self.json_result(400, error="시점 정보나 화면 캡처를 읽을 수 없습니다.")
        except OSError:
            return self.json_result(500, error="프로젝트에 시점 파일을 저장하지 못했습니다.")
        self.json_result(201 if created else 200, record=record["id"])


def reject_constant(value):
    raise ValueError(value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--port", type=int, default=18763)
    parser.add_argument("--open", action="store_true", help="Open the walk in a browser when ready.")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("port must be between 0 and 65535")
    if not args.root.is_dir():
        parser.error("root must be an existing directory")
    walk_path = "/" + quote(CAMPUS + "/캠퍼스 산책.html")
    try:
        server = CampusServer(args.root, args.port)
    except OSError:
        if not args.open:
            raise
        base = f"http://127.0.0.1:{args.port}"
        try:
            with urlopen(base + ENDPOINT + "?status=1", timeout=2) as response:
                info = json.load(response)
            project = hashlib.sha256(os.fsencode(args.root.resolve())).hexdigest()
            if info.get("service") == SERVICE["service"] and info.get("project") == project:
                webbrowser.open(base + walk_path)
                return
        except (OSError, ValueError, AttributeError):
            pass
        server = CampusServer(args.root, 0)
    with server:
        url = f"http://127.0.0.1:{server.server_port}{walk_path}"
        if sys.stdout is not None:
            print(url, flush=True)
        if args.open:
            threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
