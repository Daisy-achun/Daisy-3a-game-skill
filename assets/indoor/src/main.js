// Order matters: the controller moves the hero before the hero is posed, the camera comes after both.
import { boot } from './core/app.js';
import world from './mods/world.js';
import lamps from './mods/lamps.js';
import air from './mods/air.js';
import controller from './mods/controller.js';
import hero from './mods/hero.js';
import play from './mods/play.js';
import camera from './mods/camera.js';
import audio from './mods/audio.js';
import ui from './mods/ui.js';
boot([world, lamps, controller, hero, play, camera, air, audio, ui]);
