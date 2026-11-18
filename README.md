# How to run auto tests ?

## First time run the tests
```
cd .\playwright-tests
npm install
npm build


cd .\packages\e2e-tests\
cp .env.production .env

```

## Run tests
```
npx playwright test