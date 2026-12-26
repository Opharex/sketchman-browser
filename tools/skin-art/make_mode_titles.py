"""Carousel titles for the later game modes, in the game's own hand. Writes dist/mode-art/."""
from boomerang_items import *
if __name__=='__main__':
    for name,text in dict(rush='BOSS RUSH',pages='PAGE TURNER',potato='HOT POTATO',ink='INK SHORTAGE',doodle='DOODLE STORM').items():
        t=title(text);t.save(D+f'mode-art/title-{name}.png');print(name,t.size)
