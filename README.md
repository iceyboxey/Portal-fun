# Portal Fun

A WebXR portal-gun game for Meta Quest 3 (controllers). You are a legless torso: push and drag
yourself around with your arms, climb walls, shoot portals, and fight with a Glock 19.
Multiplayer: everyone in the same room code sees each other, and everyone's portals work for everyone.

## Run it locally

```bash
npm install
npm start
```

Open http://localhost:3000. WebXR on a headset needs https, so for the Quest use the Render URL below.

## Put it on GitHub

1. Create an empty repository on github.com (for example `portal-fun`).
2. In this folder:

```bash
git init
git add .
git commit -m "Portal Fun"
git branch -M main
git remote add origin https://github.com/YOUR-USER/portal-fun.git
git push -u origin main
```

## Deploy on Render

1. On render.com choose **New +** then **Web Service**, and connect your GitHub repository.
2. Render reads `render.yaml`. If you fill the form by hand instead: Runtime **Node**,
   Build command `npm install`, Start command `npm start`, Health check path `/health`.
3. Click **Create Web Service**. When it is live you get a URL like `https://portal-fun.onrender.com`.
4. On your Quest, open that URL in the Meta Quest Browser.

Render's free plan sleeps after about 15 minutes without traffic, so the first load after a break can take up to a minute.

## Playing with friends

On the start page type your name and a room code (the same for everyone) and press **Join room**,
then **Enter VR**. Each room holds up to 16 players.

## Controls

- Right trigger: fire the current weapon (portal gun or Glock 19)
- Right thumbstick up/down: switch weapons
- A: switch portal colour (portal gun) or reload (Glock)
- B: clear your portals
- Left hand: HP display (each bullet that hits you costs 10 HP)

## Notes

- Everything runs in the browser; the server only relays small state updates. Hits are decided by the
  shooter's headset, so it is built for friends, not for competitive play.
- Rooms and players are held in memory. Restarting the server clears them.
