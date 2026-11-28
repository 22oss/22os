# 22OS

예약 → 도착 → 자리 배정 → 요청 → 퇴장·정리를 한 흐름으로 잇는 매장 운영 시스템. 지금은 1차 MVP(매장 1곳 실증용)를 만들고 있다.

- 요구사항: [docs/prd.md](docs/prd.md)
- 계획: [docs/plan.md](docs/plan.md)

## 개발

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

## 배포

`main`에 푸시하면 production으로, PR을 열면 preview로 배포된다([.github/workflows/deploy.yml](.github/workflows/deploy.yml)).
