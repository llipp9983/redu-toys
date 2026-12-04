# REDU TOYS

레두들 스튜디오(@redoodle.studio)의 장난감 상자. 장난꾸러기 레서판다 레두가 만든 게임과 디자인을 모아 둔 사이트예요.

- 사이트: https://llipp9983.github.io/redu-toys/
- 인스타그램: https://www.instagram.com/redoodle.studio/

## 구조
- `index.html`, `css/site.css`, `js/site.js`: 빌드 없이 그대로 쓰는 정적 페이지
- `data/works.json`: 작업물 목록 (새 작업은 여기에 한 줄 추가)
- `works/<id>/`: 작업물 파일 (게임, 카드뉴스, 영상)
- `assets/brand/`: 로고, 레두, 스티커
- `tools/check.mjs`: 목록과 파일 점검 · `tools/ui_test.mjs`: 화면 동작 테스트 · `tools/build_assets.py`: 원본 이미지를 웹용으로 변환

© REDOODLE STUDIO. 레두와 모든 그림의 권리는 레두들 스튜디오에 있어요.
