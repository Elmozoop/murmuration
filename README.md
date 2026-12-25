# Murmuration

**Type something, and 5,200 starlings will write it in the sky. Nobody asked for this.**

![A flock of starlings over a sunset lake gathers into the words "hello world", then scatters](docs/murmuration.webp)

There's a lake, a sunset and a lot of birds. Give them a name or a short message and they'll sweep in, spell it out, hold it for a few seconds and then wander off, because they're birds. Drag through them and you're the hawk. They don't like the hawk.

It's a fun experiment, not a product. It runs in the browser with plain JavaScript and WebGL2, with no libraries and nothing to build.

## Things to try

- **Write your name.** Everyone does this first. You get 40 characters, in any script your device has a font for. Hindi works.
- **Hide a message in the link.** Put `#Happy-birthday-Asha` on the end of the address and the birds write it when the page opens. Cheaper than a card.
- **Ruin it.** Wait until the word is perfect, then drag straight through the middle.
- **Do nothing.** Just watch them for a bit. It's quite calming.

## Get your own birds

You need [Python](https://www.python.org) to serve the files, or any other static file server.

```
git clone https://github.com/Elmozoop/murmuration.git
cd murmuration
npm start
```

Then open http://localhost:8080. To run the tests, use `npm test` (Node 20 or newer).

## How the birds do it

**The flock.** Nobody tells it what shape to be. Each bird looks at a sample of its neighbours, keeps its distance, turns the way they turn and drifts back towards a moving roost. A 3D grid finds those neighbours, so no bird has to check all 5,200, and half the flock updates its decisions on each frame.

**The words.** The message is drawn on a hidden canvas at the largest size that fits, and the inked pixels become places to fly to. Birds and places are both sorted from left to right before they are paired, so paths rarely cross and the word sweeps in from one side. Each bird then circles its spot until it is let go.

**The drawing.** All the birds are drawn in one instanced WebGL call, with the wing beats worked out on the graphics card. The sky, sun, water and reeds are a single shader, so there are no image files. If your device starts to struggle, it draws fewer pixels. The birds never get fewer.

| File | Job |
| --- | --- |
| [`src/flock.js`](src/flock.js) | How the birds move, and how the scene is drawn |
| [`src/message.js`](src/message.js) | Turns text into places to fly to, and messages into links |
| [`src/main.js`](src/main.js) | The page: typing, dragging, pausing, adjusting quality |
| [`src/gl.js`](src/gl.js) | Small WebGL helpers |
