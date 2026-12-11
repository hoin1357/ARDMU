# 동양미래대학교 · 실내외 통합 3D v37

[공개 통합 뷰어 열기](https://hoin1357.github.io/ARDMU/campus-walk/)

전체 캠퍼스 외부와 모델링된 실내 12개 층이 같은 좌표계의 한 장면입니다. 연결된 출입문 앞에서 **E** 또는 **문 열기**를 누르고 그대로 걸어 들어갑니다. 문을 열 때 페이지를 바꾸거나 모델 파일을 다시 내려받지 않습니다. 휴대폰에서는 화면 방향 버튼으로 이동합니다.

- v36에서는 1호관 1층 차양 아래의 실제 정문과 옆 고정창을 구분했습니다. [1호관 정문에서 시작](https://hoin1357.github.io/ARDMU/campus-walk/?mode=walk&start=entry-hq1-link-1).
- 시작 화면은 캠퍼스 9동을 보여줍니다. 주변까지 보려면 건물 선택 메뉴에서 **주변 거리까지 전체 보기**를 고르세요. 확대 시 렌더링 해상도와 외관 면의 깊이 표현을 개선했습니다.
- v37에서는 동미대 **밖의 모형 519동**을 다루며 [학교 밖 전체 보기](https://hoin1357.github.io/ARDMU/campus-walk/?b=all)를 추가했습니다. 실제 사진을 입힌 면이 있는 동 145개, 위성·사진에서 확인한 대표색을 쓴 동 145개, 기존 유지 또는 재현·추정 재질만 쓰는 동 229개입니다. 건물별로 확인된 일부 면만 해당합니다. 사진은 웹 뷰어가 처음에 적용합니다. [사진과 재질의 출처 및 분류](dist/context-sources.json). 학교 건물과 이동 데이터는 변경하지 않았습니다.
- 실내가 있는 건물: 1·3·4·6·8호관, 도서관. 자료와 기존 모델에서 통로가 맞는 출입구만 연결했습니다. 2·5·7호관은 외부만 모델링했습니다.
- 1호관과 도서관의 1층 연결은 유지했습니다. 일부 출입문과 두 건물의 4층 내부 연결은 현재 양쪽 바닥 높이 또는 문 위치가 달라 보류했습니다.
- 외부의 개별 나무 102그루와 7호관 전정목에 잎 보정을 적용했습니다. 줄기·나무 위치와 보행로는 그대로입니다. 치수는 현장 실측이 아닌 영상·모델 기반 추정입니다.
- [한 파일로 다운로드](https://hoin1357.github.io/ARDMU/campus-walk/campus.bin)할 수 있는 `campus.bin`은 gzip으로 압축한 **단일 GLB**입니다. `dist/walk.bin`은 등록된 이동·출입문 데이터이며 3D 모델을 추가로 포함하지 않습니다. 두 파일은 시작할 때 준비됩니다. 원본 현장 사진·영상과 비공개 배포 설정은 들어 있지 않습니다.

## 로컬에서 열기

이 디렉터리에서 먼저 `python tools/assemble-campus.py`로 Git에 나눠 보관한 바이트를 **단일 `dist/campus.bin`**으로 복원합니다. 그런 다음 `python -m http.server 8000 --directory dist` 실행 후 `http://localhost:8000/`를 엽니다. 실행을 위해 다시 빌드할 필요는 없습니다.

`npm install` 후 `npm run build:viewer`로 브라우저 번들을 만들 수 있습니다. `src/campus-exterior/`의 등록 구성과 통합 스크립트는 v34 층별 자산과 원 제작 GLB를 입력으로 사용합니다. 검증된 공개 실행본 해시는 `SHA256SUMS`에 있습니다.

### v38: Closer opening view
The public campus and campus-with-neighborhood views open closer by default. Use the full-view control or zoom out to see the entire extent. Individual view presets, walk entry points, and model data are unchanged.
