export const starterCode = `from microbit import *
import music

demo_melody = [
    # Never gonna give you up (pickups + 1 full bar = 20 units)
    "a4:1", "b4:1", "d5:1", "b4:1",
    "f#5:3", "f#5:3", "e5:6",
    "a4:1", "b4:1", "d5:1", "b4:1",

    # Never gonna let you down (1 full bar = 16 units)
    "e5:3", "e5:3", "d5:2", "c#5:1", "b4:3",
    "a4:1", "b4:1", "d5:1", "b4:1",

    # Never gonna run around and (1 full bar = 16 units)
    "d5:4", "e5:2", "c#5:3", "b4:1", "a4:2",
    "a4:2", "e5:2",

    # desert you (1 full bar = 16 units)
    "d5:8", "r:8",
]
music.set_tempo(ticks=4, bpm=120)
music.play(demo_melody, wait=False)

display.scroll("Sigma")

while True:
    if button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    sleep(50)
`;

export const blankCode = `from microbit import *

while True:
    sleep(50)
`;
