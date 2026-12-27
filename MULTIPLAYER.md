# Neon Rift multiplayer

Open index.html and select an arena, then Multiplayer. Choose rider names and colors and select Split screen. The last rider moving wins. Each win adds a point. Enter starts a rematch and M leaves the match.

| Control | Left rider | Right rider |
| --- | --- | --- |
| Steer | A / D | Left / Right |
| Accelerate or brake | W / S | Up / Down |
| Boost | Left Shift | Right Shift |
| Jump | Space | Slash |
| Drift | F | Period |

Esc pauses split-screen. Both riders have automatic trails in duels. Solo abilities and crash replays stay in single-player.

## Private rooms

Use Node.js 22 or newer. No packages are required. In the project folder run:

    node server.cjs

Open http://127.0.0.1:8080 in two browser windows on the host for a local test. In Multiplayer, leave the room code blank and choose Create / join. Give the eight-character code to the second rider. They enter it on the same server and choose Create / join. The host chooses the arena. Both players can use either control layout online. Both must press Enter for a rematch. Leaving or losing either connection ends the room.

The default server listens only on this computer. For two devices on a trusted LAN, start it in PowerShell with:

    $env:HOST = '0.0.0.0'
    node server.cjs

Players on that network use the host computer's LAN address on port 8080. Stop with Ctrl+C. For internet play, both riders need a reachable Node host with HTTPS and unbuffered server-sent events. Static hosting alone cannot run rooms. Codes grant access to the first guest with the code. There are no accounts or persistent scores.

## Tests

    node test.cjs
    node test-split.cjs
    node test-online.cjs
