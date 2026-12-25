# Murmuration

**Type a message, and 5,200 starlings write it in the sky.**

![A flock of starlings over a sunset lake gathers into the words "hello world", then scatters](docs/murmuration.webp)

A flock wheels over a lake at sunset. Give it a name or a short message and the birds sweep in, form the words, hold them for a few seconds and break apart. Drag through them and they scatter as if you were a hawk.

It runs in the browser with plain JavaScript and WebGL2. There are no libraries and nothing to build.

## What it does

- **Writes anything you type**, up to 40 characters, in any script your device has a font for. Hindi works.
- **Puts the message in the link.** Open the page with `#Happy-birthday-Asha` on the end and the birds write that.
- **Reacts to you.** Drag through the flock, or through the words, to scatter it.
- **Adjusts to the device.** It draws fewer pixels when frames start to take too long.

## Run it

You need [Python](https://www.python.org) to serve the files, or any other static file server.

```
git clone https://github.com/Elmozoop/murmuration.git
cd murmuration
npm start
```

Then open http://localhost:8080. To run the tests, use `npm test` (Node 20 or newer).

## How it works

**The flock.** Nobody scripts its shape. Each bird looks at a sample of its neighbours, keeps its distance, turns the way they turn and drifts back towards a moving roost. A 3D grid finds those neighbours, so no bird has to check all 5,200, and half the flock updates its decisions on each frame.

**The words.** The message is drawn on a hidden canvas at the largest size that fits, and the inked pixels become places to fly to. Birds and places are both sorted from left to right before they are paired, so paths rarely cross and the word sweeps in from one side. Each bird then circles its spot until it is let go.

**The drawing.** All the birds are drawn in one instanced WebGL call, with the wing beats worked out on the graphics card. The sky, sun, water and reeds are a single shader, so there are no image files.

| File | Job |
| --- | --- |
| [`src/flock.js`](src/flock.js) | How the birds move, and how the scene is drawn |
| [`src/message.js`](src/message.js) | Turns text into places to fly to, and messages into links |
| [`src/main.js`](src/main.js) | The page: typing, dragging, pausing, adjusting quality |
| [`src/gl.js`](src/gl.js) | Small WebGL helpers |
