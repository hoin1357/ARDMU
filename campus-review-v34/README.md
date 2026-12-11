# 동양미래대학교 캠퍼스 3D 검토본 · v34

2026-12-11 기준으로 웹에서 확인한 **실내와 전체 외부 모델**을 함께 저장한 스냅샷입니다. 기존 ARDMU 실내·외부 작업 이력을 포함합니다. [실내 공개 뷰어](https://hoin1357.github.io/ARDMU/campus-review-v34/dist/)와 [전체 외부 공개 뷰어](https://hoin1357.github.io/ARDMU/campus-review-v34/dist/campus/)에서 직접 확인할 수 있습니다.

- **실내**: 1호관 1·4층, 3호관 1층, 4호관 1·6층, 6호관 1층, 8호관 1–4층의 모델링된 구역, 도서관 1·4층. 1호관–도서관 1층 연결과 도서관 계단·통로 포함.
- **외부**: 전체 캠퍼스와 주변 도로·건물, 도서관 테라스, 6·7호관 연결 구역, 7호관 화단·샛길·정문에서 난간으로 가는 길 등 v34까지의 수정.
- **구성**: `dist/`에 실행 가능한 HTML과 모델·이동 데이터, `src/`에 웹 뷰어, 내보내기 및 외부 지오메트리 패치 소스가 있습니다. `SHA256SUMS`로 저장된 파일의 해시를 대조할 수 있습니다.
- **범위**: 웹 검토용 모델과 제작 코드의 백업입니다. Blender 원본 파일을 새로 수정하거나 웹 변경분을 원본으로 역변환한 것은 아닙니다. 실제 촬영 사진·영상, 비공개 배포 설정은 포함하지 않았습니다. 전후 이미지는 모델 렌더입니다. 치수는 실측값이 아닙니다.
- **지도 출처**: [사용한 데이터·라이선스와 변환 내역](dist/campus/context-sources.json). 배포되는 주변 지도 데이터는 같은 폴더의 `context-map-data.json.gz`에 있습니다.

## 열기

저장소를 내려받고 이 폴더에서 HTTP 서버를 실행하세요. 별도 빌드는 필요 없습니다.

```bash
python -m http.server 8000 --directory dist
```

- 실내: `http://localhost:8000/`
- 전체 외부: `http://localhost:8000/campus/`
- 7호관 정문에서 난간: `http://localhost:8000/campus/?spot=h7-entry-to-rail`

`dist/floors/`의 층별 `.bin`과 `dist/campus/campus.bin`은 gzip으로 압축한 GLB입니다. 이름이 `floors.bin`인 목록과 `walk.bin` 이동 데이터는 gzip JSON입니다. 모델을 편집해 다시 빌드할 때는 ARDMU 원본과 해당 작업용 내보내기 입력이 필요합니다. 이 스냅샷을 보거나 저장된 GLB를 꺼내는 데에는 그것들이 필요하지 않습니다.
