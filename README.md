# 스트레스방 💥 (Stress Room)

링크 하나로 들어와서 다 같이 부수는 온라인 스트레스방. 로그인 없음, 설치 없음.
'산사(sansatemple.net)'처럼 링크만 누르면 바로 방에 들어와서, 같은 방에 있는 사람들과
실시간으로 같이 때리고 부순다.

- 라이브: https://stress-room.onrender.com
- Render: 서비스 `stress-room` (`srv-dcfsh00m7kps73ffl5ng`), 무료 플랜, Oregon, Public Git 저장소로 연결
- 저장소: https://github.com/noweeh91/stress-room (public)
- 스택: Node.js + Express + ws (WebSocket) · 프론트는 정적 파일, 빌드 단계 없음

## 로컬 실행

```bash
npm install
npm start          # http://localhost:3000
```

## 구조

| 파일 | 역할 |
| --- | --- |
| `server.js` | Express 정적 서버, `/healthz`, `/api/stats`, 방별 WebSocket presence·타격·박살 브로드캐스트 |
| `public/index.html` | 화면 마크업 (HUD, 무기 바, 시트) |
| `public/css/style.css` | 모바일 우선 다크 인더스트리얼 UI |
| `public/js/audio.js` | Web Audio 합성 타격음·유리/금속/종이 파괴음 + `navigator.vibrate` 진동 패턴 |
| `public/js/art.js` | 캔버스 2.5D 오브젝트 아트(모니터·접시탑·복합기·폰·서류박스·샌드백), 크랙, 스티커 태그 |
| `public/js/net.js` | 방 WebSocket 클라이언트 (자동 재연결) |
| `public/js/game.js` | 게임 루프, 스윙·타격 정지·파편 물리, 콤보/피버, 분노 게이지·피니셔 |

## 조작

- 화면 아무 곳이나 탭 = 휘두르기 (모바일), 스페이스 (데스크톱)
- 아래 무기 바: 야구방망이 · 오함마 · 연타 글러브 · 프라이팬 (키보드 1~4)
- `🔥 화나는 것 붙이기` — 문장을 적으면 대상에 노란 스티커로 붙고, 부술 때 그대로 박살난다
- 콤보 25 이상이면 **FEVER MODE** (데미지 2배, 화면 테두리 점화)
- 분노 게이지 100% → **분노 폭발** 버튼으로 화면 정리 피니셔
- `이번 판 기록` — 부순 수, 최고 콤보, 타격 수, 시간, 다시 한 판, 공유 링크

## 공유

`/?room=코드` 로 방을 나눈다. 기본 방은 `main` 이라 링크만 뿌리면 모두 같은 방에서 만난다.
서버는 방별 접속자 수·타격 위치·박살 소식을 실시간 브로드캐스트하고, 전체 박살 카운터를 유지한다.

## 참고

- iOS Safari는 `navigator.vibrate`를 막아 두었다. 그래서 모든 타격에 화면 흔들림·리코일·충격 링·플래시를
  같이 걸고, 안드로이드 크롬에서는 진동도 함께 울린다.
- Render 무료 플랜은 서버가 잠들면 첫 응답이 수십 초 걸리고, 디스크가 임시라 `data/stats.json`(누적 카운터)은
  재배포 시 초기화된다. 그래도 방 기능은 모두 메모리에서 정상 동작한다.
