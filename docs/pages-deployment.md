# ARDMU 웹 배포

이 저장소의 웹 주소는 https://hoin1357.github.io/ARDMU/ 입니다. 브랜치에 커밋을 푸시하는 것과 웹 사이트에 배포하는 것은 별개입니다. 웹은 승인된 파일만 담은 GitHub Pages 아티팩트를 사용합니다. Git LFS 저장소의 포인터를 모형 대신 올리지 않습니다.

## 배포 연결 (저장소 관리자 1회)

1. 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 지정합니다.
2. **Settings → Environments → github-pages → Deployment branches and tags**에서 배포 제한이 걸려 있다면 승인된 `dmu-interior-baseline` 브랜치가 허용되는지 확인합니다. 보호 규칙과 필요한 승인은 유지합니다.
3. `dmu-interior-baseline`의 검토된 커밋 푸시로 **Publish ARDMU on GitHub Pages** 워크플로를 실행합니다. 워크플로가 이미 실행됐지만 소스 설정 때문에 실패했다면 설정 뒤 해당 실행을 다시 실행합니다. 이 과정은 `main`의 커밋을 변경하지 않습니다.
4. Actions의 성공 상태만 보지 말고 공개 [배포 버전](https://hoin1357.github.io/ARDMU/pages-build.json)이 그 커밋인지 확인한 뒤 메인 화면, 캠퍼스 산책, 외관과 층별 평면도를 확인합니다. 원본 GLB 링크는 Git LFS 포인터가 아닌 전체 모델을 받아야 합니다.

## 검토 후 정적 아티팩트 만들기

- `tools/pages-assets.json`은 파일 경로·크기·SHA-256을 고정합니다. 새 현장 사진, 블렌더 원본, 과거 사진 대조·영상과 제작 자료는 아티팩트에 넣지 않습니다. 사진과 영상 원본은 별도로 보관합니다.
- 공개 GLB와 공개용 웹 자산을 바꿨다면 어떤 데이터가 공개되는지 먼저 확인합니다. 검토된 산출물의 크기·해시만 매니페스트에서 함께 갱신합니다. 공개 뷰어 소스가 바뀌면 새로 묶은 자바스크립트 또한 검토하고 `viewer_sha256`을 갱신합니다. 배포가 실패했다고 검사를 우회하지 않습니다.
- 로컬 재현:

  ```sh
  git lfs pull --include='동양미래대 본교 캠퍼스/동양미래대 전체 캠퍼스.glb' --exclude=''
  viewer='동양미래대 본교 캠퍼스/제작 소스/viewer'
  npm --prefix "$viewer" ci --ignore-scripts
  tmp="$(mktemp -d)"
  node "$viewer/build.cjs" --viewer-bundle "$tmp/viewer.js"
  python3 tools/stage_pages.py --output "$tmp/site" --viewer-bundle "$tmp/viewer.js" --revision "$(git rev-parse HEAD)"
  python3 -m http.server 8765 --directory "$tmp/site"
  ```

- 브라우저에서 3D 연결이 끊기면 미리보기가 남습니다. 페이지는 자동으로 재시작하지 않습니다. 다시 시도하려면 화면의 **3D 다시 열기**를 누릅니다.
