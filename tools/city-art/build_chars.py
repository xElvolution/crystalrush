#!/usr/bin/env python3
"""Compose hero64 walk sheets for the player and town folk into apps/web/public/city/chars."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
HERO = os.environ.get("HERO64", "/workspace/crystalrush-ref/hero64")
sys.path.insert(0, HERO)
from compose import compose, starter
OUT = os.path.join(HERE, "..", "..", "apps", "web", "public", "city", "chars")
os.makedirs(OUT, exist_ok=True)
starter(1, action="walk").save(os.path.join(OUT, "player.png"))
folk = {
    "npc_1": dict(bt="f", skin=2, hair="braid", hair_color="auburn", outfit="farmer", hat="straw"),
    "npc_2": dict(bt="m", skin=2, hair="shaggy", hair_color="black", outfit="fisher", hat="beanie"),
    "npc_3": dict(bt="f", skin=5, hair="braid", hair_color="black", outfit="fisher", hat=None),
    "npc_4": dict(bt="m", skin=4, hair="messy", hair_color="silver", outfit="farmer", hat=None),
    "npc_5": dict(bt="f", skin=1, hair="braid", hair_color="teal", outfit="miner", hat=None),
    "npc_6": dict(bt="m", skin=6, hair="messy", hair_color="black", outfit="miner", hat="hardhat"),
}
for k, v in folk.items():
    compose(action="walk", **v).save(os.path.join(OUT, k + ".png"))
print("ok")
