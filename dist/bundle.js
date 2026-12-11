(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // phaser-global:phaser
  var require_phaser = __commonJS({
    "phaser-global:phaser"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // node_modules/howler/dist/howler.js
  var require_howler = __commonJS({
    "node_modules/howler/dist/howler.js"(exports) {
      (function() {
        "use strict";
        var HowlerGlobal2 = function() {
          this.init();
        };
        HowlerGlobal2.prototype = {
          /**
           * Initialize the global Howler object.
           * @return {Howler}
           */
          init: function() {
            var self = this || Howler3;
            self._counter = 1e3;
            self._html5AudioPool = [];
            self.html5PoolSize = 10;
            self._codecs = {};
            self._howls = [];
            self._muted = false;
            self._volume = 1;
            self._canPlayEvent = "canplaythrough";
            self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
            self.masterGain = null;
            self.noAudio = false;
            self.usingWebAudio = true;
            self.autoSuspend = true;
            self.ctx = null;
            self.autoUnlock = true;
            self._setup();
            return self;
          },
          /**
           * Get/set the global volume for all sounds.
           * @param  {Float} vol Volume from 0.0 to 1.0.
           * @return {Howler/Float}     Returns self or current volume.
           */
          volume: function(vol) {
            var self = this || Howler3;
            vol = parseFloat(vol);
            if (!self.ctx) {
              setupAudioContext();
            }
            if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
              self._volume = vol;
              if (self._muted) {
                return self;
              }
              if (self.usingWebAudio) {
                self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              }
              for (var i = 0; i < self._howls.length; i++) {
                if (!self._howls[i]._webAudio) {
                  var ids = self._howls[i]._getSoundIds();
                  for (var j = 0; j < ids.length; j++) {
                    var sound = self._howls[i]._soundById(ids[j]);
                    if (sound && sound._node) {
                      sound._node.volume = sound._volume * vol;
                    }
                  }
                }
              }
              return self;
            }
            return self._volume;
          },
          /**
           * Handle muting and unmuting globally.
           * @param  {Boolean} muted Is muted or not.
           */
          mute: function(muted) {
            var self = this || Howler3;
            if (!self.ctx) {
              setupAudioContext();
            }
            self._muted = muted;
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.muted = muted ? true : sound._muted;
                  }
                }
              }
            }
            return self;
          },
          /**
           * Handle stopping all sounds globally.
           */
          stop: function() {
            var self = this || Howler3;
            for (var i = 0; i < self._howls.length; i++) {
              self._howls[i].stop();
            }
            return self;
          },
          /**
           * Unload and destroy all currently loaded Howl objects.
           * @return {Howler}
           */
          unload: function() {
            var self = this || Howler3;
            for (var i = self._howls.length - 1; i >= 0; i--) {
              self._howls[i].unload();
            }
            if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
              self.ctx.close();
              self.ctx = null;
              setupAudioContext();
            }
            return self;
          },
          /**
           * Check for codec support of specific extension.
           * @param  {String} ext Audio file extention.
           * @return {Boolean}
           */
          codecs: function(ext) {
            return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
          },
          /**
           * Setup various state values for global tracking.
           * @return {Howler}
           */
          _setup: function() {
            var self = this || Howler3;
            self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
            self._autoSuspend();
            if (!self.usingWebAudio) {
              if (typeof Audio !== "undefined") {
                try {
                  var test = new Audio();
                  if (typeof test.oncanplaythrough === "undefined") {
                    self._canPlayEvent = "canplay";
                  }
                } catch (e) {
                  self.noAudio = true;
                }
              } else {
                self.noAudio = true;
              }
            }
            try {
              var test = new Audio();
              if (test.muted) {
                self.noAudio = true;
              }
            } catch (e) {
            }
            if (!self.noAudio) {
              self._setupCodecs();
            }
            return self;
          },
          /**
           * Check for browser support for various codecs and cache the results.
           * @return {Howler}
           */
          _setupCodecs: function() {
            var self = this || Howler3;
            var audioTest = null;
            try {
              audioTest = typeof Audio !== "undefined" ? new Audio() : null;
            } catch (err) {
              return self;
            }
            if (!audioTest || typeof audioTest.canPlayType !== "function") {
              return self;
            }
            var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
            var ua = self._navigator ? self._navigator.userAgent : "";
            var checkOpera = ua.match(/OPR\/(\d+)/g);
            var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
            var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
            var safariVersion = ua.match(/Version\/(.*?) /);
            var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
            self._codecs = {
              mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
              mpeg: !!mpegTest,
              opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
              ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
              oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
              wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
              aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
              caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
              m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
              m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
              mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
              weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
              webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
              dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
              flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
            };
            return self;
          },
          /**
           * Some browsers/devices will only allow audio to be played after a user interaction.
           * Attempt to automatically unlock audio on the first user interaction.
           * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
           * @return {Howler}
           */
          _unlockAudio: function() {
            var self = this || Howler3;
            if (self._audioUnlocked || !self.ctx) {
              return;
            }
            self._audioUnlocked = false;
            self.autoUnlock = false;
            if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
              self._mobileUnloaded = true;
              self.unload();
            }
            self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
            var unlock = function(e) {
              while (self._html5AudioPool.length < self.html5PoolSize) {
                try {
                  var audioNode = new Audio();
                  audioNode._unlocked = true;
                  self._releaseHtml5Audio(audioNode);
                } catch (e2) {
                  self.noAudio = true;
                  break;
                }
              }
              for (var i = 0; i < self._howls.length; i++) {
                if (!self._howls[i]._webAudio) {
                  var ids = self._howls[i]._getSoundIds();
                  for (var j = 0; j < ids.length; j++) {
                    var sound = self._howls[i]._soundById(ids[j]);
                    if (sound && sound._node && !sound._node._unlocked) {
                      sound._node._unlocked = true;
                      sound._node.load();
                    }
                  }
                }
              }
              self._autoResume();
              var source = self.ctx.createBufferSource();
              source.buffer = self._scratchBuffer;
              source.connect(self.ctx.destination);
              if (typeof source.start === "undefined") {
                source.noteOn(0);
              } else {
                source.start(0);
              }
              if (typeof self.ctx.resume === "function") {
                self.ctx.resume();
              }
              source.onended = function() {
                source.disconnect(0);
                self._audioUnlocked = true;
                document.removeEventListener("touchstart", unlock, true);
                document.removeEventListener("touchend", unlock, true);
                document.removeEventListener("click", unlock, true);
                document.removeEventListener("keydown", unlock, true);
                for (var i2 = 0; i2 < self._howls.length; i2++) {
                  self._howls[i2]._emit("unlock");
                }
              };
            };
            document.addEventListener("touchstart", unlock, true);
            document.addEventListener("touchend", unlock, true);
            document.addEventListener("click", unlock, true);
            document.addEventListener("keydown", unlock, true);
            return self;
          },
          /**
           * Get an unlocked HTML5 Audio object from the pool. If none are left,
           * return a new Audio object and throw a warning.
           * @return {Audio} HTML5 Audio object.
           */
          _obtainHtml5Audio: function() {
            var self = this || Howler3;
            if (self._html5AudioPool.length) {
              return self._html5AudioPool.pop();
            }
            var testPlay = new Audio().play();
            if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
              testPlay.catch(function() {
                console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
              });
            }
            return new Audio();
          },
          /**
           * Return an activated HTML5 Audio object to the pool.
           * @return {Howler}
           */
          _releaseHtml5Audio: function(audio2) {
            var self = this || Howler3;
            if (audio2._unlocked) {
              self._html5AudioPool.push(audio2);
            }
            return self;
          },
          /**
           * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
           * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
           * @return {Howler}
           */
          _autoSuspend: function() {
            var self = this;
            if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
              return;
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (self._howls[i]._webAudio) {
                for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                  if (!self._howls[i]._sounds[j]._paused) {
                    return self;
                  }
                }
              }
            }
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
            }
            self._suspendTimer = setTimeout(function() {
              if (!self.autoSuspend) {
                return;
              }
              self._suspendTimer = null;
              self.state = "suspending";
              var handleSuspension = function() {
                self.state = "suspended";
                if (self._resumeAfterSuspend) {
                  delete self._resumeAfterSuspend;
                  self._autoResume();
                }
              };
              self.ctx.suspend().then(handleSuspension, handleSuspension);
            }, 3e4);
            return self;
          },
          /**
           * Automatically resume the Web Audio AudioContext when a new sound is played.
           * @return {Howler}
           */
          _autoResume: function() {
            var self = this;
            if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
              return;
            }
            if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
              self.ctx.resume().then(function() {
                self.state = "running";
                for (var i = 0; i < self._howls.length; i++) {
                  self._howls[i]._emit("resume");
                }
              });
              if (self._suspendTimer) {
                clearTimeout(self._suspendTimer);
                self._suspendTimer = null;
              }
            } else if (self.state === "suspending") {
              self._resumeAfterSuspend = true;
            }
            return self;
          }
        };
        var Howler3 = new HowlerGlobal2();
        var Howl3 = function(o) {
          var self = this;
          if (!o.src || o.src.length === 0) {
            console.error("An array of source files must be passed with any new Howl.");
            return;
          }
          self.init(o);
        };
        Howl3.prototype = {
          /**
           * Initialize a new Howl group object.
           * @param  {Object} o Passed in properties for this group.
           * @return {Howl}
           */
          init: function(o) {
            var self = this;
            if (!Howler3.ctx) {
              setupAudioContext();
            }
            self._autoplay = o.autoplay || false;
            self._format = typeof o.format !== "string" ? o.format : [o.format];
            self._html5 = o.html5 || false;
            self._muted = o.mute || false;
            self._loop = o.loop || false;
            self._pool = o.pool || 5;
            self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
            self._rate = o.rate || 1;
            self._sprite = o.sprite || {};
            self._src = typeof o.src !== "string" ? o.src : [o.src];
            self._volume = o.volume !== void 0 ? o.volume : 1;
            self._xhr = {
              method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
              headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
              withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
            };
            self._duration = 0;
            self._state = "unloaded";
            self._sounds = [];
            self._endTimers = {};
            self._queue = [];
            self._playLock = false;
            self._onend = o.onend ? [{ fn: o.onend }] : [];
            self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
            self._onload = o.onload ? [{ fn: o.onload }] : [];
            self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
            self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
            self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
            self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
            self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
            self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
            self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
            self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
            self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
            self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
            self._onresume = [];
            self._webAudio = Howler3.usingWebAudio && !self._html5;
            if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
              Howler3._unlockAudio();
            }
            Howler3._howls.push(self);
            if (self._autoplay) {
              self._queue.push({
                event: "play",
                action: function() {
                  self.play();
                }
              });
            }
            if (self._preload && self._preload !== "none") {
              self.load();
            }
            return self;
          },
          /**
           * Load the audio file.
           * @return {Howler}
           */
          load: function() {
            var self = this;
            var url = null;
            if (Howler3.noAudio) {
              self._emit("loaderror", null, "No audio support.");
              return;
            }
            if (typeof self._src === "string") {
              self._src = [self._src];
            }
            for (var i = 0; i < self._src.length; i++) {
              var ext, str;
              if (self._format && self._format[i]) {
                ext = self._format[i];
              } else {
                str = self._src[i];
                if (typeof str !== "string") {
                  self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                  continue;
                }
                ext = /^data:audio\/([^;,]+);/i.exec(str);
                if (!ext) {
                  ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
                }
                if (ext) {
                  ext = ext[1].toLowerCase();
                }
              }
              if (!ext) {
                console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
              }
              if (ext && Howler3.codecs(ext)) {
                url = self._src[i];
                break;
              }
            }
            if (!url) {
              self._emit("loaderror", null, "No codec support for selected audio sources.");
              return;
            }
            self._src = url;
            self._state = "loading";
            if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
              self._html5 = true;
              self._webAudio = false;
            }
            new Sound2(self);
            if (self._webAudio) {
              loadBuffer(self);
            }
            return self;
          },
          /**
           * Play a sound or resume previous playback.
           * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
           * @param  {Boolean} internal Internal Use: true prevents event firing.
           * @return {Number}          Sound ID.
           */
          play: function(sprite, internal) {
            var self = this;
            var id = null;
            if (typeof sprite === "number") {
              id = sprite;
              sprite = null;
            } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
              return null;
            } else if (typeof sprite === "undefined") {
              sprite = "__default";
              if (!self._playLock) {
                var num = 0;
                for (var i = 0; i < self._sounds.length; i++) {
                  if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                    num++;
                    id = self._sounds[i]._id;
                  }
                }
                if (num === 1) {
                  sprite = null;
                } else {
                  id = null;
                }
              }
            }
            var sound = id ? self._soundById(id) : self._inactiveSound();
            if (!sound) {
              return null;
            }
            if (id && !sprite) {
              sprite = sound._sprite || "__default";
            }
            if (self._state !== "loaded") {
              sound._sprite = sprite;
              sound._ended = false;
              var soundId = sound._id;
              self._queue.push({
                event: "play",
                action: function() {
                  self.play(soundId);
                }
              });
              return soundId;
            }
            if (id && !sound._paused) {
              if (!internal) {
                self._loadQueue("play");
              }
              return sound._id;
            }
            if (self._webAudio) {
              Howler3._autoResume();
            }
            var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
            var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
            var timeout = duration * 1e3 / Math.abs(sound._rate);
            var start = self._sprite[sprite][0] / 1e3;
            var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
            sound._sprite = sprite;
            sound._ended = false;
            var setParams = function() {
              sound._paused = false;
              sound._seek = seek;
              sound._start = start;
              sound._stop = stop;
              sound._loop = !!(sound._loop || self._sprite[sprite][2]);
            };
            if (seek >= stop) {
              self._ended(sound);
              return;
            }
            var node = sound._node;
            if (self._webAudio) {
              var playWebAudio = function() {
                self._playLock = false;
                setParams();
                self._refreshBuffer(sound);
                var vol = sound._muted || self._muted ? 0 : sound._volume;
                node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                sound._playStart = Howler3.ctx.currentTime;
                if (typeof node.bufferSource.start === "undefined") {
                  sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
                } else {
                  sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
                }
                if (timeout !== Infinity) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                if (!internal) {
                  setTimeout(function() {
                    self._emit("play", sound._id);
                    self._loadQueue();
                  }, 0);
                }
              };
              if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
                playWebAudio();
              } else {
                self._playLock = true;
                self.once("resume", playWebAudio);
                self._clearTimer(sound._id);
              }
            } else {
              var playHtml5 = function() {
                node.currentTime = seek;
                node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
                node.volume = sound._volume * Howler3.volume();
                node.playbackRate = sound._rate;
                try {
                  var play = node.play();
                  if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                    self._playLock = true;
                    setParams();
                    play.then(function() {
                      self._playLock = false;
                      node._unlocked = true;
                      if (!internal) {
                        self._emit("play", sound._id);
                      } else {
                        self._loadQueue();
                      }
                    }).catch(function() {
                      self._playLock = false;
                      self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                      sound._ended = true;
                      sound._paused = true;
                    });
                  } else if (!internal) {
                    self._playLock = false;
                    setParams();
                    self._emit("play", sound._id);
                  }
                  node.playbackRate = sound._rate;
                  if (node.paused) {
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    return;
                  }
                  if (sprite !== "__default" || sound._loop) {
                    self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                  } else {
                    self._endTimers[sound._id] = function() {
                      self._ended(sound);
                      node.removeEventListener("ended", self._endTimers[sound._id], false);
                    };
                    node.addEventListener("ended", self._endTimers[sound._id], false);
                  }
                } catch (err) {
                  self._emit("playerror", sound._id, err);
                }
              };
              if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
                node.src = self._src;
                node.load();
              }
              var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
              if (node.readyState >= 3 || loadedNoReadyState) {
                playHtml5();
              } else {
                self._playLock = true;
                self._state = "loading";
                var listener = function() {
                  self._state = "loaded";
                  playHtml5();
                  node.removeEventListener(Howler3._canPlayEvent, listener, false);
                };
                node.addEventListener(Howler3._canPlayEvent, listener, false);
                self._clearTimer(sound._id);
              }
            }
            return sound._id;
          },
          /**
           * Pause playback and save current position.
           * @param  {Number} id The sound ID (empty to pause all in group).
           * @return {Howl}
           */
          pause: function(id) {
            var self = this;
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "pause",
                action: function() {
                  self.pause(id);
                }
              });
              return self;
            }
            var ids = self._getSoundIds(id);
            for (var i = 0; i < ids.length; i++) {
              self._clearTimer(ids[i]);
              var sound = self._soundById(ids[i]);
              if (sound && !sound._paused) {
                sound._seek = self.seek(ids[i]);
                sound._rateSeek = 0;
                sound._paused = true;
                self._stopFade(ids[i]);
                if (sound._node) {
                  if (self._webAudio) {
                    if (!sound._node.bufferSource) {
                      continue;
                    }
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                    sound._node.pause();
                  }
                }
              }
              if (!arguments[1]) {
                self._emit("pause", sound ? sound._id : null);
              }
            }
            return self;
          },
          /**
           * Stop playback and reset to start.
           * @param  {Number} id The sound ID (empty to stop all in group).
           * @param  {Boolean} internal Internal Use: true prevents event firing.
           * @return {Howl}
           */
          stop: function(id, internal) {
            var self = this;
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "stop",
                action: function() {
                  self.stop(id);
                }
              });
              return self;
            }
            var ids = self._getSoundIds(id);
            for (var i = 0; i < ids.length; i++) {
              self._clearTimer(ids[i]);
              var sound = self._soundById(ids[i]);
              if (sound) {
                sound._seek = sound._start || 0;
                sound._rateSeek = 0;
                sound._paused = true;
                sound._ended = true;
                self._stopFade(ids[i]);
                if (sound._node) {
                  if (self._webAudio) {
                    if (sound._node.bufferSource) {
                      if (typeof sound._node.bufferSource.stop === "undefined") {
                        sound._node.bufferSource.noteOff(0);
                      } else {
                        sound._node.bufferSource.stop(0);
                      }
                      self._cleanBuffer(sound._node);
                    }
                  } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                    sound._node.currentTime = sound._start || 0;
                    sound._node.pause();
                    if (sound._node.duration === Infinity) {
                      self._clearSound(sound._node);
                    }
                  }
                }
                if (!internal) {
                  self._emit("stop", sound._id);
                }
              }
            }
            return self;
          },
          /**
           * Mute/unmute a single sound or all sounds in this Howl group.
           * @param  {Boolean} muted Set to true to mute and false to unmute.
           * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
           * @return {Howl}
           */
          mute: function(muted, id) {
            var self = this;
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "mute",
                action: function() {
                  self.mute(muted, id);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              if (typeof muted === "boolean") {
                self._muted = muted;
              } else {
                return self._muted;
              }
            }
            var ids = self._getSoundIds(id);
            for (var i = 0; i < ids.length; i++) {
              var sound = self._soundById(ids[i]);
              if (sound) {
                sound._muted = muted;
                if (sound._interval) {
                  self._stopFade(sound._id);
                }
                if (self._webAudio && sound._node) {
                  sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.muted = Howler3._muted ? true : muted;
                }
                self._emit("mute", sound._id);
              }
            }
            return self;
          },
          /**
           * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
           *   volume() -> Returns the group's volume value.
           *   volume(id) -> Returns the sound id's current volume.
           *   volume(vol) -> Sets the volume of all sounds in this Howl group.
           *   volume(vol, id) -> Sets the volume of passed sound id.
           * @return {Howl/Number} Returns self or current volume.
           */
          volume: function() {
            var self = this;
            var args = arguments;
            var vol, id;
            if (args.length === 0) {
              return self._volume;
            } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
              var ids = self._getSoundIds();
              var index = ids.indexOf(args[0]);
              if (index >= 0) {
                id = parseInt(args[0], 10);
              } else {
                vol = parseFloat(args[0]);
              }
            } else if (args.length >= 2) {
              vol = parseFloat(args[0]);
              id = parseInt(args[1], 10);
            }
            var sound;
            if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
              if (self._state !== "loaded" || self._playLock) {
                self._queue.push({
                  event: "volume",
                  action: function() {
                    self.volume.apply(self, args);
                  }
                });
                return self;
              }
              if (typeof id === "undefined") {
                self._volume = vol;
              }
              id = self._getSoundIds(id);
              for (var i = 0; i < id.length; i++) {
                sound = self._soundById(id[i]);
                if (sound) {
                  sound._volume = vol;
                  if (!args[2]) {
                    self._stopFade(id[i]);
                  }
                  if (self._webAudio && sound._node && !sound._muted) {
                    sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                  } else if (sound._node && !sound._muted) {
                    sound._node.volume = vol * Howler3.volume();
                  }
                  self._emit("volume", sound._id);
                }
              }
            } else {
              sound = id ? self._soundById(id) : self._sounds[0];
              return sound ? sound._volume : 0;
            }
            return self;
          },
          /**
           * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
           * @param  {Number} from The value to fade from (0.0 to 1.0).
           * @param  {Number} to   The volume to fade to (0.0 to 1.0).
           * @param  {Number} len  Time in milliseconds to fade.
           * @param  {Number} id   The sound id (omit to fade all sounds).
           * @return {Howl}
           */
          fade: function(from, to, len, id) {
            var self = this;
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "fade",
                action: function() {
                  self.fade(from, to, len, id);
                }
              });
              return self;
            }
            from = Math.min(Math.max(0, parseFloat(from)), 1);
            to = Math.min(Math.max(0, parseFloat(to)), 1);
            len = parseFloat(len);
            self.volume(from, id);
            var ids = self._getSoundIds(id);
            for (var i = 0; i < ids.length; i++) {
              var sound = self._soundById(ids[i]);
              if (sound) {
                if (!id) {
                  self._stopFade(ids[i]);
                }
                if (self._webAudio && !sound._muted) {
                  var currentTime = Howler3.ctx.currentTime;
                  var end = currentTime + len / 1e3;
                  sound._volume = from;
                  sound._node.gain.setValueAtTime(from, currentTime);
                  sound._node.gain.linearRampToValueAtTime(to, end);
                }
                self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
              }
            }
            return self;
          },
          /**
           * Starts the internal interval to fade a sound.
           * @param  {Object} sound Reference to sound to fade.
           * @param  {Number} from The value to fade from (0.0 to 1.0).
           * @param  {Number} to   The volume to fade to (0.0 to 1.0).
           * @param  {Number} len  Time in milliseconds to fade.
           * @param  {Number} id   The sound id to fade.
           * @param  {Boolean} isGroup   If true, set the volume on the group.
           */
          _startFadeInterval: function(sound, from, to, len, id, isGroup) {
            var self = this;
            var vol = from;
            var diff = to - from;
            var steps = Math.abs(diff / 0.01);
            var stepLen = Math.max(4, steps > 0 ? len / steps : len);
            var lastTick = Date.now();
            sound._fadeTo = to;
            sound._interval = setInterval(function() {
              var tick = (Date.now() - lastTick) / len;
              lastTick = Date.now();
              vol += diff * tick;
              vol = Math.round(vol * 100) / 100;
              if (diff < 0) {
                vol = Math.max(to, vol);
              } else {
                vol = Math.min(to, vol);
              }
              if (self._webAudio) {
                sound._volume = vol;
              } else {
                self.volume(vol, sound._id, true);
              }
              if (isGroup) {
                self._volume = vol;
              }
              if (to < from && vol <= to || to > from && vol >= to) {
                clearInterval(sound._interval);
                sound._interval = null;
                sound._fadeTo = null;
                self.volume(to, sound._id);
                self._emit("fade", sound._id);
              }
            }, stepLen);
          },
          /**
           * Internal method that stops the currently playing fade when
           * a new fade starts, volume is changed or the sound is stopped.
           * @param  {Number} id The sound id.
           * @return {Howl}
           */
          _stopFade: function(id) {
            var self = this;
            var sound = self._soundById(id);
            if (sound && sound._interval) {
              if (self._webAudio) {
                sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
              }
              clearInterval(sound._interval);
              sound._interval = null;
              self.volume(sound._fadeTo, id);
              sound._fadeTo = null;
              self._emit("fade", id);
            }
            return self;
          },
          /**
           * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
           *   loop() -> Returns the group's loop value.
           *   loop(id) -> Returns the sound id's loop value.
           *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
           *   loop(loop, id) -> Sets the loop value of passed sound id.
           * @return {Howl/Boolean} Returns self or current loop value.
           */
          loop: function() {
            var self = this;
            var args = arguments;
            var loop, id, sound;
            if (args.length === 0) {
              return self._loop;
            } else if (args.length === 1) {
              if (typeof args[0] === "boolean") {
                loop = args[0];
                self._loop = loop;
              } else {
                sound = self._soundById(parseInt(args[0], 10));
                return sound ? sound._loop : false;
              }
            } else if (args.length === 2) {
              loop = args[0];
              id = parseInt(args[1], 10);
            }
            var ids = self._getSoundIds(id);
            for (var i = 0; i < ids.length; i++) {
              sound = self._soundById(ids[i]);
              if (sound) {
                sound._loop = loop;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.loop = loop;
                  if (loop) {
                    sound._node.bufferSource.loopStart = sound._start || 0;
                    sound._node.bufferSource.loopEnd = sound._stop;
                    if (self.playing(ids[i])) {
                      self.pause(ids[i], true);
                      self.play(ids[i], true);
                    }
                  }
                }
              }
            }
            return self;
          },
          /**
           * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
           *   rate() -> Returns the first sound node's current playback rate.
           *   rate(id) -> Returns the sound id's current playback rate.
           *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
           *   rate(rate, id) -> Sets the playback rate of passed sound id.
           * @return {Howl/Number} Returns self or the current playback rate.
           */
          rate: function() {
            var self = this;
            var args = arguments;
            var rate, id;
            if (args.length === 0) {
              id = self._sounds[0]._id;
            } else if (args.length === 1) {
              var ids = self._getSoundIds();
              var index = ids.indexOf(args[0]);
              if (index >= 0) {
                id = parseInt(args[0], 10);
              } else {
                rate = parseFloat(args[0]);
              }
            } else if (args.length === 2) {
              rate = parseFloat(args[0]);
              id = parseInt(args[1], 10);
            }
            var sound;
            if (typeof rate === "number") {
              if (self._state !== "loaded" || self._playLock) {
                self._queue.push({
                  event: "rate",
                  action: function() {
                    self.rate.apply(self, args);
                  }
                });
                return self;
              }
              if (typeof id === "undefined") {
                self._rate = rate;
              }
              id = self._getSoundIds(id);
              for (var i = 0; i < id.length; i++) {
                sound = self._soundById(id[i]);
                if (sound) {
                  if (self.playing(id[i])) {
                    sound._rateSeek = self.seek(id[i]);
                    sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                  }
                  sound._rate = rate;
                  if (self._webAudio && sound._node && sound._node.bufferSource) {
                    sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                  } else if (sound._node) {
                    sound._node.playbackRate = rate;
                  }
                  var seek = self.seek(id[i]);
                  var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                  var timeout = duration * 1e3 / Math.abs(sound._rate);
                  if (self._endTimers[id[i]] || !sound._paused) {
                    self._clearTimer(id[i]);
                    self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                  }
                  self._emit("rate", sound._id);
                }
              }
            } else {
              sound = self._soundById(id);
              return sound ? sound._rate : self._rate;
            }
            return self;
          },
          /**
           * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
           *   seek() -> Returns the first sound node's current seek position.
           *   seek(id) -> Returns the sound id's current seek position.
           *   seek(seek) -> Sets the seek position of the first sound node.
           *   seek(seek, id) -> Sets the seek position of passed sound id.
           * @return {Howl/Number} Returns self or the current seek position.
           */
          seek: function() {
            var self = this;
            var args = arguments;
            var seek, id;
            if (args.length === 0) {
              if (self._sounds.length) {
                id = self._sounds[0]._id;
              }
            } else if (args.length === 1) {
              var ids = self._getSoundIds();
              var index = ids.indexOf(args[0]);
              if (index >= 0) {
                id = parseInt(args[0], 10);
              } else if (self._sounds.length) {
                id = self._sounds[0]._id;
                seek = parseFloat(args[0]);
              }
            } else if (args.length === 2) {
              seek = parseFloat(args[0]);
              id = parseInt(args[1], 10);
            }
            if (typeof id === "undefined") {
              return 0;
            }
            if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
              self._queue.push({
                event: "seek",
                action: function() {
                  self.seek.apply(self, args);
                }
              });
              return self;
            }
            var sound = self._soundById(id);
            if (sound) {
              if (typeof seek === "number" && seek >= 0) {
                var playing = self.playing(id);
                if (playing) {
                  self.pause(id, true);
                }
                sound._seek = seek;
                sound._ended = false;
                self._clearTimer(id);
                if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                  sound._node.currentTime = seek;
                }
                var seekAndEmit = function() {
                  if (playing) {
                    self.play(id, true);
                  }
                  self._emit("seek", id);
                };
                if (playing && !self._webAudio) {
                  var emitSeek = function() {
                    if (!self._playLock) {
                      seekAndEmit();
                    } else {
                      setTimeout(emitSeek, 0);
                    }
                  };
                  setTimeout(emitSeek, 0);
                } else {
                  seekAndEmit();
                }
              } else {
                if (self._webAudio) {
                  var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                  var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                  return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
                } else {
                  return sound._node.currentTime;
                }
              }
            }
            return self;
          },
          /**
           * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
           * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
           * @return {Boolean} True if playing and false if not.
           */
          playing: function(id) {
            var self = this;
            if (typeof id === "number") {
              var sound = self._soundById(id);
              return sound ? !sound._paused : false;
            }
            for (var i = 0; i < self._sounds.length; i++) {
              if (!self._sounds[i]._paused) {
                return true;
              }
            }
            return false;
          },
          /**
           * Get the duration of this sound. Passing a sound id will return the sprite duration.
           * @param  {Number} id The sound id to check. If none is passed, return full source duration.
           * @return {Number} Audio duration in seconds.
           */
          duration: function(id) {
            var self = this;
            var duration = self._duration;
            var sound = self._soundById(id);
            if (sound) {
              duration = self._sprite[sound._sprite][1] / 1e3;
            }
            return duration;
          },
          /**
           * Returns the current loaded state of this Howl.
           * @return {String} 'unloaded', 'loading', 'loaded'
           */
          state: function() {
            return this._state;
          },
          /**
           * Unload and destroy the current Howl object.
           * This will immediately stop all sound instances attached to this group.
           */
          unload: function() {
            var self = this;
            var sounds = self._sounds;
            for (var i = 0; i < sounds.length; i++) {
              if (!sounds[i]._paused) {
                self.stop(sounds[i]._id);
              }
              if (!self._webAudio) {
                self._clearSound(sounds[i]._node);
                sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
                sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
                sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
                Howler3._releaseHtml5Audio(sounds[i]._node);
              }
              delete sounds[i]._node;
              self._clearTimer(sounds[i]._id);
            }
            var index = Howler3._howls.indexOf(self);
            if (index >= 0) {
              Howler3._howls.splice(index, 1);
            }
            var remCache = true;
            for (i = 0; i < Howler3._howls.length; i++) {
              if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
                remCache = false;
                break;
              }
            }
            if (cache && remCache) {
              delete cache[self._src];
            }
            Howler3.noAudio = false;
            self._state = "unloaded";
            self._sounds = [];
            self = null;
            return null;
          },
          /**
           * Listen to a custom event.
           * @param  {String}   event Event name.
           * @param  {Function} fn    Listener to call.
           * @param  {Number}   id    (optional) Only listen to events for this sound.
           * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
           * @return {Howl}
           */
          on: function(event, fn, id, once) {
            var self = this;
            var events = self["_on" + event];
            if (typeof fn === "function") {
              events.push(once ? { id, fn, once } : { id, fn });
            }
            return self;
          },
          /**
           * Remove a custom event. Call without parameters to remove all events.
           * @param  {String}   event Event name.
           * @param  {Function} fn    Listener to remove. Leave empty to remove all.
           * @param  {Number}   id    (optional) Only remove events for this sound.
           * @return {Howl}
           */
          off: function(event, fn, id) {
            var self = this;
            var events = self["_on" + event];
            var i = 0;
            if (typeof fn === "number") {
              id = fn;
              fn = null;
            }
            if (fn || id) {
              for (i = 0; i < events.length; i++) {
                var isId = id === events[i].id;
                if (fn === events[i].fn && isId || !fn && isId) {
                  events.splice(i, 1);
                  break;
                }
              }
            } else if (event) {
              self["_on" + event] = [];
            } else {
              var keys = Object.keys(self);
              for (i = 0; i < keys.length; i++) {
                if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                  self[keys[i]] = [];
                }
              }
            }
            return self;
          },
          /**
           * Listen to a custom event and remove it once fired.
           * @param  {String}   event Event name.
           * @param  {Function} fn    Listener to call.
           * @param  {Number}   id    (optional) Only listen to events for this sound.
           * @return {Howl}
           */
          once: function(event, fn, id) {
            var self = this;
            self.on(event, fn, id, 1);
            return self;
          },
          /**
           * Emit all events of a specific type and pass the sound id.
           * @param  {String} event Event name.
           * @param  {Number} id    Sound ID.
           * @param  {Number} msg   Message to go with event.
           * @return {Howl}
           */
          _emit: function(event, id, msg) {
            var self = this;
            var events = self["_on" + event];
            for (var i = events.length - 1; i >= 0; i--) {
              if (!events[i].id || events[i].id === id || event === "load") {
                setTimeout(function(fn) {
                  fn.call(this, id, msg);
                }.bind(self, events[i].fn), 0);
                if (events[i].once) {
                  self.off(event, events[i].fn, events[i].id);
                }
              }
            }
            self._loadQueue(event);
            return self;
          },
          /**
           * Queue of actions initiated before the sound has loaded.
           * These will be called in sequence, with the next only firing
           * after the previous has finished executing (even if async like play).
           * @return {Howl}
           */
          _loadQueue: function(event) {
            var self = this;
            if (self._queue.length > 0) {
              var task = self._queue[0];
              if (task.event === event) {
                self._queue.shift();
                self._loadQueue();
              }
              if (!event) {
                task.action();
              }
            }
            return self;
          },
          /**
           * Fired when playback ends at the end of the duration.
           * @param  {Sound} sound The sound object to work with.
           * @return {Howl}
           */
          _ended: function(sound) {
            var self = this;
            var sprite = sound._sprite;
            if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
              setTimeout(self._ended.bind(self, sound), 100);
              return self;
            }
            var loop = !!(sound._loop || self._sprite[sprite][2]);
            self._emit("end", sound._id);
            if (!self._webAudio && loop) {
              self.stop(sound._id, true).play(sound._id);
            }
            if (self._webAudio && loop) {
              self._emit("play", sound._id);
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._playStart = Howler3.ctx.currentTime;
              var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
              self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
            }
            if (self._webAudio && !loop) {
              sound._paused = true;
              sound._ended = true;
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              self._clearTimer(sound._id);
              self._cleanBuffer(sound._node);
              Howler3._autoSuspend();
            }
            if (!self._webAudio && !loop) {
              self.stop(sound._id, true);
            }
            return self;
          },
          /**
           * Clear the end timer for a sound playback.
           * @param  {Number} id The sound ID.
           * @return {Howl}
           */
          _clearTimer: function(id) {
            var self = this;
            if (self._endTimers[id]) {
              if (typeof self._endTimers[id] !== "function") {
                clearTimeout(self._endTimers[id]);
              } else {
                var sound = self._soundById(id);
                if (sound && sound._node) {
                  sound._node.removeEventListener("ended", self._endTimers[id], false);
                }
              }
              delete self._endTimers[id];
            }
            return self;
          },
          /**
           * Return the sound identified by this ID, or return null.
           * @param  {Number} id Sound ID
           * @return {Object}    Sound object or null.
           */
          _soundById: function(id) {
            var self = this;
            for (var i = 0; i < self._sounds.length; i++) {
              if (id === self._sounds[i]._id) {
                return self._sounds[i];
              }
            }
            return null;
          },
          /**
           * Return an inactive sound from the pool or create a new one.
           * @return {Sound} Sound playback object.
           */
          _inactiveSound: function() {
            var self = this;
            self._drain();
            for (var i = 0; i < self._sounds.length; i++) {
              if (self._sounds[i]._ended) {
                return self._sounds[i].reset();
              }
            }
            return new Sound2(self);
          },
          /**
           * Drain excess inactive sounds from the pool.
           */
          _drain: function() {
            var self = this;
            var limit = self._pool;
            var cnt = 0;
            var i = 0;
            if (self._sounds.length < limit) {
              return;
            }
            for (i = 0; i < self._sounds.length; i++) {
              if (self._sounds[i]._ended) {
                cnt++;
              }
            }
            for (i = self._sounds.length - 1; i >= 0; i--) {
              if (cnt <= limit) {
                return;
              }
              if (self._sounds[i]._ended) {
                if (self._webAudio && self._sounds[i]._node) {
                  self._sounds[i]._node.disconnect(0);
                }
                self._sounds.splice(i, 1);
                cnt--;
              }
            }
          },
          /**
           * Get all ID's from the sounds pool.
           * @param  {Number} id Only return one ID if one is passed.
           * @return {Array}    Array of IDs.
           */
          _getSoundIds: function(id) {
            var self = this;
            if (typeof id === "undefined") {
              var ids = [];
              for (var i = 0; i < self._sounds.length; i++) {
                ids.push(self._sounds[i]._id);
              }
              return ids;
            } else {
              return [id];
            }
          },
          /**
           * Load the sound back into the buffer source.
           * @param  {Sound} sound The sound object to work with.
           * @return {Howl}
           */
          _refreshBuffer: function(sound) {
            var self = this;
            sound._node.bufferSource = Howler3.ctx.createBufferSource();
            sound._node.bufferSource.buffer = cache[self._src];
            if (sound._panner) {
              sound._node.bufferSource.connect(sound._panner);
            } else {
              sound._node.bufferSource.connect(sound._node);
            }
            sound._node.bufferSource.loop = sound._loop;
            if (sound._loop) {
              sound._node.bufferSource.loopStart = sound._start || 0;
              sound._node.bufferSource.loopEnd = sound._stop || 0;
            }
            sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
            return self;
          },
          /**
           * Prevent memory leaks by cleaning up the buffer source after playback.
           * @param  {Object} node Sound's audio node containing the buffer source.
           * @return {Howl}
           */
          _cleanBuffer: function(node) {
            var self = this;
            var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
            if (!node.bufferSource) {
              return self;
            }
            if (Howler3._scratchBuffer && node.bufferSource) {
              node.bufferSource.onended = null;
              node.bufferSource.disconnect(0);
              if (isIOS) {
                try {
                  node.bufferSource.buffer = Howler3._scratchBuffer;
                } catch (e) {
                }
              }
            }
            node.bufferSource = null;
            return self;
          },
          /**
           * Set the source to a 0-second silence to stop any downloading (except in IE).
           * @param  {Object} node Audio node to clear.
           */
          _clearSound: function(node) {
            var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
            if (!checkIE) {
              node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
            }
          }
        };
        var Sound2 = function(howl) {
          this._parent = howl;
          this.init();
        };
        Sound2.prototype = {
          /**
           * Initialize a new Sound object.
           * @return {Sound}
           */
          init: function() {
            var self = this;
            var parent = self._parent;
            self._muted = parent._muted;
            self._loop = parent._loop;
            self._volume = parent._volume;
            self._rate = parent._rate;
            self._seek = 0;
            self._paused = true;
            self._ended = true;
            self._sprite = "__default";
            self._id = ++Howler3._counter;
            parent._sounds.push(self);
            self.create();
            return self;
          },
          /**
           * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
           * @return {Sound}
           */
          create: function() {
            var self = this;
            var parent = self._parent;
            var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
            if (parent._webAudio) {
              self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
              self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
              self._node.paused = true;
              self._node.connect(Howler3.masterGain);
            } else if (!Howler3.noAudio) {
              self._node = Howler3._obtainHtml5Audio();
              self._errorFn = self._errorListener.bind(self);
              self._node.addEventListener("error", self._errorFn, false);
              self._loadFn = self._loadListener.bind(self);
              self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
              self._endFn = self._endListener.bind(self);
              self._node.addEventListener("ended", self._endFn, false);
              self._node.src = parent._src;
              self._node.preload = parent._preload === true ? "auto" : parent._preload;
              self._node.volume = volume * Howler3.volume();
              self._node.load();
            }
            return self;
          },
          /**
           * Reset the parameters of this sound to the original state (for recycle).
           * @return {Sound}
           */
          reset: function() {
            var self = this;
            var parent = self._parent;
            self._muted = parent._muted;
            self._loop = parent._loop;
            self._volume = parent._volume;
            self._rate = parent._rate;
            self._seek = 0;
            self._rateSeek = 0;
            self._paused = true;
            self._ended = true;
            self._sprite = "__default";
            self._id = ++Howler3._counter;
            return self;
          },
          /**
           * HTML5 Audio error listener callback.
           */
          _errorListener: function() {
            var self = this;
            self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
            self._node.removeEventListener("error", self._errorFn, false);
          },
          /**
           * HTML5 Audio canplaythrough listener callback.
           */
          _loadListener: function() {
            var self = this;
            var parent = self._parent;
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (Object.keys(parent._sprite).length === 0) {
              parent._sprite = { __default: [0, parent._duration * 1e3] };
            }
            if (parent._state !== "loaded") {
              parent._state = "loaded";
              parent._emit("load");
              parent._loadQueue();
            }
            self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
          },
          /**
           * HTML5 Audio ended listener callback.
           */
          _endListener: function() {
            var self = this;
            var parent = self._parent;
            if (parent._duration === Infinity) {
              parent._duration = Math.ceil(self._node.duration * 10) / 10;
              if (parent._sprite.__default[1] === Infinity) {
                parent._sprite.__default[1] = parent._duration * 1e3;
              }
              parent._ended(self);
            }
            self._node.removeEventListener("ended", self._endFn, false);
          }
        };
        var cache = {};
        var loadBuffer = function(self) {
          var url = self._src;
          if (cache[url]) {
            self._duration = cache[url].duration;
            loadSound(self);
            return;
          }
          if (/^data:[^;]+;base64,/.test(url)) {
            var data = atob(url.split(",")[1]);
            var dataView = new Uint8Array(data.length);
            for (var i = 0; i < data.length; ++i) {
              dataView[i] = data.charCodeAt(i);
            }
            decodeAudioData(dataView.buffer, self);
          } else {
            var xhr = new XMLHttpRequest();
            xhr.open(self._xhr.method, url, true);
            xhr.withCredentials = self._xhr.withCredentials;
            xhr.responseType = "arraybuffer";
            if (self._xhr.headers) {
              Object.keys(self._xhr.headers).forEach(function(key) {
                xhr.setRequestHeader(key, self._xhr.headers[key]);
              });
            }
            xhr.onload = function() {
              var code = (xhr.status + "")[0];
              if (code !== "0" && code !== "2" && code !== "3") {
                self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
                return;
              }
              decodeAudioData(xhr.response, self);
            };
            xhr.onerror = function() {
              if (self._webAudio) {
                self._html5 = true;
                self._webAudio = false;
                self._sounds = [];
                delete cache[url];
                self.load();
              }
            };
            safeXhrSend(xhr);
          }
        };
        var safeXhrSend = function(xhr) {
          try {
            xhr.send();
          } catch (e) {
            xhr.onerror();
          }
        };
        var decodeAudioData = function(arraybuffer, self) {
          var error = function() {
            self._emit("loaderror", null, "Decoding audio data failed.");
          };
          var success = function(buffer) {
            if (buffer && self._sounds.length > 0) {
              cache[self._src] = buffer;
              loadSound(self, buffer);
            } else {
              error();
            }
          };
          if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
            Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
          } else {
            Howler3.ctx.decodeAudioData(arraybuffer, success, error);
          }
        };
        var loadSound = function(self, buffer) {
          if (buffer && !self._duration) {
            self._duration = buffer.duration;
          }
          if (Object.keys(self._sprite).length === 0) {
            self._sprite = { __default: [0, self._duration * 1e3] };
          }
          if (self._state !== "loaded") {
            self._state = "loaded";
            self._emit("load");
            self._loadQueue();
          }
        };
        var setupAudioContext = function() {
          if (!Howler3.usingWebAudio) {
            return;
          }
          try {
            if (typeof AudioContext !== "undefined") {
              Howler3.ctx = new AudioContext();
            } else if (typeof webkitAudioContext !== "undefined") {
              Howler3.ctx = new webkitAudioContext();
            } else {
              Howler3.usingWebAudio = false;
            }
          } catch (e) {
            Howler3.usingWebAudio = false;
          }
          if (!Howler3.ctx) {
            Howler3.usingWebAudio = false;
          }
          var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
          var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
          var version = appVersion ? parseInt(appVersion[1], 10) : null;
          if (iOS && version && version < 9) {
            var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
            if (Howler3._navigator && !safari) {
              Howler3.usingWebAudio = false;
            }
          }
          if (Howler3.usingWebAudio) {
            Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
            Howler3.masterGain.connect(Howler3.ctx.destination);
          }
          Howler3._setup();
        };
        if (typeof define === "function" && define.amd) {
          define([], function() {
            return {
              Howler: Howler3,
              Howl: Howl3
            };
          });
        }
        if (typeof exports !== "undefined") {
          exports.Howler = Howler3;
          exports.Howl = Howl3;
        }
        if (typeof global !== "undefined") {
          global.HowlerGlobal = HowlerGlobal2;
          global.Howler = Howler3;
          global.Howl = Howl3;
          global.Sound = Sound2;
        } else if (typeof window !== "undefined") {
          window.HowlerGlobal = HowlerGlobal2;
          window.Howler = Howler3;
          window.Howl = Howl3;
          window.Sound = Sound2;
        }
      })();
      (function() {
        "use strict";
        HowlerGlobal.prototype._pos = [0, 0, 0];
        HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
        HowlerGlobal.prototype.stereo = function(pan) {
          var self = this;
          if (!self.ctx || !self.ctx.listener) {
            return self;
          }
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].stereo(pan);
          }
          return self;
        };
        HowlerGlobal.prototype.pos = function(x, y, z) {
          var self = this;
          if (!self.ctx || !self.ctx.listener) {
            return self;
          }
          y = typeof y !== "number" ? self._pos[1] : y;
          z = typeof z !== "number" ? self._pos[2] : z;
          if (typeof x === "number") {
            self._pos = [x, y, z];
            if (typeof self.ctx.listener.positionX !== "undefined") {
              self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
              self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
              self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
            } else {
              self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
            }
          } else {
            return self._pos;
          }
          return self;
        };
        HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
          var self = this;
          if (!self.ctx || !self.ctx.listener) {
            return self;
          }
          var or = self._orientation;
          y = typeof y !== "number" ? or[1] : y;
          z = typeof z !== "number" ? or[2] : z;
          xUp = typeof xUp !== "number" ? or[3] : xUp;
          yUp = typeof yUp !== "number" ? or[4] : yUp;
          zUp = typeof zUp !== "number" ? or[5] : zUp;
          if (typeof x === "number") {
            self._orientation = [x, y, z, xUp, yUp, zUp];
            if (typeof self.ctx.listener.forwardX !== "undefined") {
              self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
              self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
              self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
              self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
              self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
              self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
            } else {
              self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
            }
          } else {
            return or;
          }
          return self;
        };
        Howl.prototype.init = /* @__PURE__ */ (function(_super) {
          return function(o) {
            var self = this;
            self._orientation = o.orientation || [1, 0, 0];
            self._stereo = o.stereo || null;
            self._pos = o.pos || null;
            self._pannerAttr = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
            };
            self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
            self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
            self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
            return _super.call(this, o);
          };
        })(Howl.prototype.init);
        Howl.prototype.stereo = function(pan, id) {
          var self = this;
          if (!self._webAudio) {
            return self;
          }
          if (self._state !== "loaded") {
            self._queue.push({
              event: "stereo",
              action: function() {
                self.stereo(pan, id);
              }
            });
            return self;
          }
          var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
          if (typeof id === "undefined") {
            if (typeof pan === "number") {
              self._stereo = pan;
              self._pos = [pan, 0, 0];
            } else {
              return self._stereo;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (typeof pan === "number") {
                sound._stereo = pan;
                sound._pos = [pan, 0, 0];
                if (sound._node) {
                  sound._pannerAttr.panningModel = "equalpower";
                  if (!sound._panner || !sound._panner.pan) {
                    setupPanner(sound, pannerType);
                  }
                  if (pannerType === "spatial") {
                    if (typeof sound._panner.positionX !== "undefined") {
                      sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                      sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                      sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                    } else {
                      sound._panner.setPosition(pan, 0, 0);
                    }
                  } else {
                    sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                  }
                }
                self._emit("stereo", sound._id);
              } else {
                return sound._stereo;
              }
            }
          }
          return self;
        };
        Howl.prototype.pos = function(x, y, z, id) {
          var self = this;
          if (!self._webAudio) {
            return self;
          }
          if (self._state !== "loaded") {
            self._queue.push({
              event: "pos",
              action: function() {
                self.pos(x, y, z, id);
              }
            });
            return self;
          }
          y = typeof y !== "number" ? 0 : y;
          z = typeof z !== "number" ? -0.5 : z;
          if (typeof id === "undefined") {
            if (typeof x === "number") {
              self._pos = [x, y, z];
            } else {
              return self._pos;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (typeof x === "number") {
                sound._pos = [x, y, z];
                if (sound._node) {
                  if (!sound._panner || sound._panner.pan) {
                    setupPanner(sound, "spatial");
                  }
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(x, y, z);
                  }
                }
                self._emit("pos", sound._id);
              } else {
                return sound._pos;
              }
            }
          }
          return self;
        };
        Howl.prototype.orientation = function(x, y, z, id) {
          var self = this;
          if (!self._webAudio) {
            return self;
          }
          if (self._state !== "loaded") {
            self._queue.push({
              event: "orientation",
              action: function() {
                self.orientation(x, y, z, id);
              }
            });
            return self;
          }
          y = typeof y !== "number" ? self._orientation[1] : y;
          z = typeof z !== "number" ? self._orientation[2] : z;
          if (typeof id === "undefined") {
            if (typeof x === "number") {
              self._orientation = [x, y, z];
            } else {
              return self._orientation;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (typeof x === "number") {
                sound._orientation = [x, y, z];
                if (sound._node) {
                  if (!sound._panner) {
                    if (!sound._pos) {
                      sound._pos = self._pos || [0, 0, -0.5];
                    }
                    setupPanner(sound, "spatial");
                  }
                  if (typeof sound._panner.orientationX !== "undefined") {
                    sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                    sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                    sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setOrientation(x, y, z);
                  }
                }
                self._emit("orientation", sound._id);
              } else {
                return sound._orientation;
              }
            }
          }
          return self;
        };
        Howl.prototype.pannerAttr = function() {
          var self = this;
          var args = arguments;
          var o, id, sound;
          if (!self._webAudio) {
            return self;
          }
          if (args.length === 0) {
            return self._pannerAttr;
          } else if (args.length === 1) {
            if (typeof args[0] === "object") {
              o = args[0];
              if (typeof id === "undefined") {
                if (!o.pannerAttr) {
                  o.pannerAttr = {
                    coneInnerAngle: o.coneInnerAngle,
                    coneOuterAngle: o.coneOuterAngle,
                    coneOuterGain: o.coneOuterGain,
                    distanceModel: o.distanceModel,
                    maxDistance: o.maxDistance,
                    refDistance: o.refDistance,
                    rolloffFactor: o.rolloffFactor,
                    panningModel: o.panningModel
                  };
                }
                self._pannerAttr = {
                  coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                  coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                  coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                  distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                  maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                  refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                  rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                  panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
                };
              }
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._pannerAttr : self._pannerAttr;
            }
          } else if (args.length === 2) {
            o = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              var pa = sound._pannerAttr;
              pa = {
                coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
                coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
                coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
                distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
                maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
                refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
                rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
                panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
              };
              var panner = sound._panner;
              if (!panner) {
                if (!sound._pos) {
                  sound._pos = self._pos || [0, 0, -0.5];
                }
                setupPanner(sound, "spatial");
                panner = sound._panner;
              }
              panner.coneInnerAngle = pa.coneInnerAngle;
              panner.coneOuterAngle = pa.coneOuterAngle;
              panner.coneOuterGain = pa.coneOuterGain;
              panner.distanceModel = pa.distanceModel;
              panner.maxDistance = pa.maxDistance;
              panner.refDistance = pa.refDistance;
              panner.rolloffFactor = pa.rolloffFactor;
              panner.panningModel = pa.panningModel;
            }
          }
          return self;
        };
        Sound.prototype.init = /* @__PURE__ */ (function(_super) {
          return function() {
            var self = this;
            var parent = self._parent;
            self._orientation = parent._orientation;
            self._stereo = parent._stereo;
            self._pos = parent._pos;
            self._pannerAttr = parent._pannerAttr;
            _super.call(this);
            if (self._stereo) {
              parent.stereo(self._stereo);
            } else if (self._pos) {
              parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
            }
          };
        })(Sound.prototype.init);
        Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
          return function() {
            var self = this;
            var parent = self._parent;
            self._orientation = parent._orientation;
            self._stereo = parent._stereo;
            self._pos = parent._pos;
            self._pannerAttr = parent._pannerAttr;
            if (self._stereo) {
              parent.stereo(self._stereo);
            } else if (self._pos) {
              parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
            } else if (self._panner) {
              self._panner.disconnect(0);
              self._panner = void 0;
              parent._refreshBuffer(self);
            }
            return _super.call(this);
          };
        })(Sound.prototype.reset);
        var setupPanner = function(sound, type) {
          type = type || "spatial";
          if (type === "spatial") {
            sound._panner = Howler.ctx.createPanner();
            sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
            sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
            sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
            sound._panner.distanceModel = sound._pannerAttr.distanceModel;
            sound._panner.maxDistance = sound._pannerAttr.maxDistance;
            sound._panner.refDistance = sound._pannerAttr.refDistance;
            sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
            sound._panner.panningModel = sound._pannerAttr.panningModel;
            if (typeof sound._panner.positionX !== "undefined") {
              sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
              sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
              sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
            } else {
              sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
            }
            if (typeof sound._panner.orientationX !== "undefined") {
              sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
              sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
              sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
            } else {
              sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
            }
          } else {
            sound._panner = Howler.ctx.createStereoPanner();
            sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
          }
          sound._panner.connect(sound._node);
          if (!sound._paused) {
            sound._parent.pause(sound._id, true).play(sound._id, true);
          }
        };
      })();
    }
  });

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/main.ts
  var import_phaser2 = __toESM(require_phaser());

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/audio.ts
  var import_howler = __toESM(require_howler());
  var AudioManager = class {
    constructor() {
      __publicField(this, "bgm", null);
      __publicField(this, "sfx", {});
      __publicField(this, "muted", false);
      __publicField(this, "unlocked", false);
      __publicField(this, "bgmWanted", false);
      __publicField(this, "enVoice", null);
      __publicField(this, "fallbackCtx", null);
      __publicField(this, "noiseBuffer", null);
      this.initSpeechVoice();
    }
    initSpeechVoice() {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const pickVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        if (!voices.length) return;
        this.enVoice = voices.find((v) => /en[-_]US/i.test(v.lang) && /Google|Natural|Samantha|Daniel/i.test(v.name)) || voices.find((v) => /en[-_]US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang)) || null;
      };
      pickVoice();
      window.speechSynthesis.onvoiceschanged = pickVoice;
    }
    getAudioCtx() {
      if (typeof window === "undefined") return null;
      if (import_howler.Howler.ctx) return import_howler.Howler.ctx;
      if (!this.fallbackCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) {
          try {
            this.fallbackCtx = new Ctx();
          } catch {
            return null;
          }
        }
      }
      return this.fallbackCtx;
    }
    getNoiseBuffer(ctx) {
      if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
        return this.noiseBuffer;
      }
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return buf;
    }
    unlock() {
      if (this.unlocked) {
        const ctx2 = this.getAudioCtx();
        if (ctx2 && ctx2.state === "suspended") {
          ctx2.resume().catch(() => {
          });
        }
        return;
      }
      this.unlocked = true;
      this.ensureLoaded();
      const ctx = this.getAudioCtx();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      if (this.bgmWanted && !this.muted && this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    }
    ensureLoaded() {
      if (this.bgm) return;
      this.bgm = new import_howler.Howl({
        src: ["assets/audio/bgm_battle.mp3"],
        loop: true,
        volume: 0.28,
        html5: false
      });
      const map = {
        correct: { file: "sfx_correct.wav", vol: 0.48 },
        wrong: { file: "sfx_wrong.wav", vol: 0.52 },
        slash: { file: "sfx_slash.wav", vol: 0.45 },
        magic: { file: "sfx_magic.wav", vol: 0.48 },
        hit: { file: "sfx_hit.wav", vol: 0.5 },
        crit: { file: "sfx_crit.wav", vol: 0.6 },
        count: { file: "sfx_count.wav", vol: 0.48 },
        go: { file: "sfx_go.wav", vol: 0.56 },
        ko: { file: "sfx_ko.wav", vol: 0.65 },
        victory: { file: "sfx_victory.wav", vol: 0.62 },
        click: { file: "sfx_click.wav", vol: 0.42 }
      };
      Object.keys(map).forEach((key) => {
        const entry = map[key];
        if (!entry) return;
        this.sfx[key] = new import_howler.Howl({
          src: [`assets/audio/${entry.file}`],
          volume: entry.vol
        });
      });
      import_howler.Howler.mute(this.muted);
    }
    setMuted(muted) {
      this.muted = muted;
      import_howler.Howler.mute(muted);
      if (muted && typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
        }
      }
      if (!muted && this.unlocked && this.bgmWanted && this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    }
    isMuted() {
      return this.muted;
    }
    startBgm() {
      this.bgmWanted = true;
      if (!this.unlocked) return;
      this.ensureLoaded();
      if (!this.muted && this.bgm && !this.bgm.playing()) {
        this.bgm.rate(1);
        this.bgm.volume(0.28);
        this.bgm.play();
      }
    }
    stopBgm() {
      this.bgmWanted = false;
      if (this.bgm && this.bgm.playing()) {
        this.bgm.stop();
      }
    }
    setBgmVolume(vol) {
      if (this.bgm) {
        this.bgm.volume(vol);
      }
    }
    /** Dynamically scale BGM tempo & intensity for Boss battles and high Combo streaks */
    setBattleIntensity(isBoss, combo) {
      if (!this.bgm) return;
      const bossBoost = isBoss ? 0.05 : 0;
      const comboBoost = combo >= 15 ? 0.1 : combo >= 10 ? 0.075 : combo >= 5 ? 0.045 : 0;
      const rate = Math.min(1.15, 1 + bossBoost + comboBoost);
      const vol = Math.min(0.36, 0.28 + (isBoss ? 0.03 : 0) + (combo >= 5 ? 0.03 : 0));
      this.bgm.rate(rate);
      this.bgm.volume(vol);
    }
    playSfx(name) {
      if (this.muted || !this.unlocked) return;
      this.ensureLoaded();
      this.sfx[name]?.play();
      this.playSynthCombatSfx(name);
    }
    /** Crisp, zero-latency Web Audio API combat synthesis layered for punchy action feel */
    playSynthCombatSfx(name) {
      const ctx = this.getAudioCtx();
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      try {
        if (name === "whoosh") {
          const src = ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.Q.value = 1.8;
          filter.frequency.setValueAtTime(340, now);
          filter.frequency.exponentialRampToValueAtTime(1750, now + 0.075);
          filter.frequency.exponentialRampToValueAtTime(420, now + 0.17);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(1e-3, now);
          gain.gain.linearRampToValueAtTime(0.28, now + 0.045);
          gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
          src.connect(filter).connect(gain).connect(ctx.destination);
          src.start(now);
          src.stop(now + 0.19);
          return;
        }
        if (name === "slash") {
          const src = ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer(ctx);
          const hp = ctx.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.setValueAtTime(1600, now);
          hp.frequency.exponentialRampToValueAtTime(4200, now + 0.09);
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(1e-3, now);
          ng.gain.linearRampToValueAtTime(0.32, now + 0.015);
          ng.gain.exponentialRampToValueAtTime(1e-3, now + 0.15);
          src.connect(hp).connect(ng).connect(ctx.destination);
          src.start(now);
          src.stop(now + 0.16);
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(920, now);
          osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
          const og = ctx.createGain();
          og.gain.setValueAtTime(0.16, now);
          og.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
          osc.connect(og).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.13);
          return;
        }
        if (name === "hit") {
          const sub = ctx.createOscillator();
          sub.type = "triangle";
          sub.frequency.setValueAtTime(185, now);
          sub.frequency.exponentialRampToValueAtTime(42, now + 0.14);
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.42, now);
          sg.gain.exponentialRampToValueAtTime(1e-3, now + 0.15);
          sub.connect(sg).connect(ctx.destination);
          sub.start(now);
          sub.stop(now + 0.16);
          const crack = ctx.createBufferSource();
          crack.buffer = this.getNoiseBuffer(ctx);
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1200;
          const cg = ctx.createGain();
          cg.gain.setValueAtTime(0.28, now);
          cg.gain.exponentialRampToValueAtTime(1e-3, now + 0.07);
          crack.connect(bp).connect(cg).connect(ctx.destination);
          crack.start(now);
          crack.stop(now + 0.08);
          return;
        }
        if (name === "crit") {
          const sub = ctx.createOscillator();
          sub.type = "sawtooth";
          sub.frequency.setValueAtTime(220, now);
          sub.frequency.exponentialRampToValueAtTime(38, now + 0.22);
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.32, now);
          sg.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
          sub.connect(sg).connect(ctx.destination);
          sub.start(now);
          sub.stop(now + 0.25);
          [1046.5, 1568, 2093].forEach((freq, i) => {
            const chime = ctx.createOscillator();
            chime.type = "triangle";
            chime.frequency.setValueAtTime(freq, now + i * 0.02);
            const cg = ctx.createGain();
            cg.gain.setValueAtTime(0.14, now + i * 0.02);
            cg.gain.exponentialRampToValueAtTime(1e-3, now + 0.28 + i * 0.03);
            chime.connect(cg).connect(ctx.destination);
            chime.start(now + i * 0.02);
            chime.stop(now + 0.32 + i * 0.03);
          });
          return;
        }
        if (name === "clang") {
          const freqs = [1180, 1790, 2640, 3580];
          freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            osc.type = idx % 2 === 0 ? "square" : "triangle";
            osc.frequency.setValueAtTime(f * (1 + (Math.random() - 0.5) * 0.02), now);
            osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.32);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.16 / (idx * 0.5 + 1), now);
            g.gain.exponentialRampToValueAtTime(1e-3, now + 0.34 - idx * 0.04);
            const hp2 = ctx.createBiquadFilter();
            hp2.type = "highpass";
            hp2.frequency.value = 800;
            osc.connect(hp2).connect(g).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.36);
          });
          const spark = ctx.createBufferSource();
          spark.buffer = this.getNoiseBuffer(ctx);
          const hp = ctx.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.value = 2800;
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.32, now);
          sg.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
          spark.connect(hp).connect(sg).connect(ctx.destination);
          spark.start(now);
          spark.stop(now + 0.12);
          return;
        }
        if (name === "ultimate") {
          const rumble = ctx.createBufferSource();
          rumble.buffer = this.getNoiseBuffer(ctx);
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(1400, now);
          lp.frequency.exponentialRampToValueAtTime(140, now + 0.72);
          const rg = ctx.createGain();
          rg.gain.setValueAtTime(0.55, now);
          rg.gain.exponentialRampToValueAtTime(1e-3, now + 0.78);
          rumble.connect(lp).connect(rg).connect(ctx.destination);
          rumble.start(now);
          rumble.stop(now + 0.8);
          const boom = ctx.createOscillator();
          boom.type = "sine";
          boom.frequency.setValueAtTime(135, now);
          boom.frequency.exponentialRampToValueAtTime(28, now + 0.52);
          const bg = ctx.createGain();
          bg.gain.setValueAtTime(0.52, now);
          bg.gain.exponentialRampToValueAtTime(1e-3, now + 0.56);
          boom.connect(bg).connect(ctx.destination);
          boom.start(now);
          boom.stop(now + 0.58);
          const zap = ctx.createOscillator();
          zap.type = "sawtooth";
          zap.frequency.setValueAtTime(2200, now);
          zap.frequency.exponentialRampToValueAtTime(280, now + 0.22);
          const zg = ctx.createGain();
          zg.gain.setValueAtTime(0.18, now);
          zg.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
          zap.connect(zg).connect(ctx.destination);
          zap.start(now);
          zap.stop(now + 0.25);
          return;
        }
        if (name === "ko") {
          const boom = ctx.createOscillator();
          boom.type = "sine";
          boom.frequency.setValueAtTime(125, now);
          boom.frequency.exponentialRampToValueAtTime(24, now + 0.75);
          const bg = ctx.createGain();
          bg.gain.setValueAtTime(0.65, now);
          bg.gain.exponentialRampToValueAtTime(1e-3, now + 0.82);
          boom.connect(bg).connect(ctx.destination);
          boom.start(now);
          boom.stop(now + 0.85);
          const blast = ctx.createBufferSource();
          blast.buffer = this.getNoiseBuffer(ctx);
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(2400, now);
          lp.frequency.exponentialRampToValueAtTime(180, now + 0.65);
          const blg = ctx.createGain();
          blg.gain.setValueAtTime(0.5, now);
          blg.gain.exponentialRampToValueAtTime(1e-3, now + 0.72);
          blast.connect(lp).connect(blg).connect(ctx.destination);
          blast.start(now);
          blast.stop(now + 0.75);
        }
      } catch {
      }
    }
    speakWord(word, rate = 1) {
      if (this.muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(word);
        utter.lang = "en-US";
        if (this.enVoice) utter.voice = this.enVoice;
        utter.rate = rate;
        utter.pitch = 1.02;
        utter.volume = 0.95;
        window.speechSynthesis.speak(utter);
      } catch {
      }
    }
  };
  var audio = new AudioManager();

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/platform.ts
  var STATS_KEY = "vocab_arena_stats_v1";
  var memoryFallback = /* @__PURE__ */ new Map();
  var DEFAULT_STATS = {
    schemaVersion: 2,
    totalScore: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    currentStreak: 0,
    bestStreak: 0,
    fastestWinMs: null,
    muted: false,
    exp: 0,
    heroLevel: 1,
    coins: 0,
    highestStage: 1
  };
  function safeLocalGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  }
  function safeLocalSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
  }
  function sanitizeStats(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_STATS };
    }
    const r = raw;
    return {
      schemaVersion: 2,
      totalScore: Number.isFinite(r.totalScore) ? Math.max(0, Math.floor(r.totalScore)) : 0,
      wins: Number.isFinite(r.wins) ? Math.max(0, Math.floor(r.wins)) : 0,
      losses: Number.isFinite(r.losses) ? Math.max(0, Math.floor(r.losses)) : 0,
      draws: Number.isFinite(r.draws) ? Math.max(0, Math.floor(r.draws)) : 0,
      currentStreak: Number.isFinite(r.currentStreak) ? Math.max(0, Math.floor(r.currentStreak)) : 0,
      bestStreak: Number.isFinite(r.bestStreak) ? Math.max(0, Math.floor(r.bestStreak)) : 0,
      fastestWinMs: typeof r.fastestWinMs === "number" && Number.isFinite(r.fastestWinMs) && r.fastestWinMs > 0 ? Math.floor(r.fastestWinMs) : null,
      muted: Boolean(r.muted),
      exp: Number.isFinite(r.exp) ? Math.max(0, Math.floor(r.exp)) : 0,
      heroLevel: Number.isFinite(r.heroLevel) ? Math.max(1, Math.floor(r.heroLevel)) : 1,
      coins: Number.isFinite(r.coins) ? Math.max(0, Math.floor(r.coins)) : 0,
      highestStage: Number.isFinite(r.highestStage) ? Math.max(1, Math.floor(r.highestStage)) : 1
    };
  }
  async function loadPlayerStats() {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        const val = await Promise.race([
          pfStorage.get(STATS_KEY, DEFAULT_STATS),
          new Promise((resolve) => setTimeout(() => resolve(null), 1200))
        ]);
        if (val) return sanitizeStats(val);
      }
    } catch {
    }
    const rawStr = safeLocalGet(STATS_KEY);
    if (rawStr) {
      try {
        return sanitizeStats(JSON.parse(rawStr));
      } catch {
        return { ...DEFAULT_STATS };
      }
    }
    return { ...DEFAULT_STATS };
  }
  async function savePlayerStats(stats) {
    const clean = sanitizeStats(stats);
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        await pfStorage.set(STATS_KEY, clean);
        return;
      }
    } catch {
    }
    safeLocalSet(STATS_KEY, JSON.stringify(clean));
  }
  function registerAutoSave(getStats) {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage?.onAutoSave) {
        return pfStorage.onAutoSave(
          () => ({
            [STATS_KEY]: sanitizeStats(getStats())
          }),
          { intervalMs: 1e4 }
        );
      }
    } catch {
    }
    return () => {
    };
  }

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/vocabData.ts
  var VOCAB_BANK = {
    A1: [
      { word: "apple", ipa: "/\u02C8\xE6p.\u0259l/", meaning: "qu\u1EA3 t\xE1o", pos: "n", level: "A1" },
      { word: "water", ipa: "/\u02C8w\u0254\u02D0.t\u0259r/", meaning: "n\u01B0\u1EDBc u\u1ED1ng", pos: "n", level: "A1" },
      { word: "house", ipa: "/ha\u028As/", meaning: "ng\xF4i nh\xE0", pos: "n", level: "A1" },
      { word: "friend", ipa: "/frend/", meaning: "ng\u01B0\u1EDDi b\u1EA1n", pos: "n", level: "A1" },
      { word: "school", ipa: "/sku\u02D0l/", meaning: "tr\u01B0\u1EDDng h\u1ECDc", pos: "n", level: "A1" },
      { word: "teacher", ipa: "/\u02C8ti\u02D0.t\u0283\u0259r/", meaning: "gi\xE1o vi\xEAn", pos: "n", level: "A1" },
      { word: "family", ipa: "/\u02C8f\xE6m.\u0259l.i/", meaning: "gia \u0111\xECnh", pos: "n", level: "A1" },
      { word: "morning", ipa: "/\u02C8m\u0254\u02D0.n\u026A\u014B/", meaning: "bu\u1ED5i s\xE1ng", pos: "n", level: "A1" },
      { word: "happy", ipa: "/\u02C8h\xE6p.i/", meaning: "vui v\u1EBB", pos: "adj", level: "A1" },
      { word: "hungry", ipa: "/\u02C8h\u028C\u014B.\u0261ri/", meaning: "\u0111\xF3i b\u1EE5ng", pos: "adj", level: "A1" },
      { word: "bright", ipa: "/bra\u026At/", meaning: "t\u01B0\u01A1i s\xE1ng", pos: "adj", level: "A1" },
      { word: "clean", ipa: "/kli\u02D0n/", meaning: "s\u1EA1ch s\u1EBD", pos: "adj", level: "A1" },
      { word: "fast", ipa: "/f\u0251\u02D0st/", meaning: "nhanh ch\xF3ng", pos: "adj", level: "A1" },
      { word: "strong", ipa: "/str\u0252\u014B/", meaning: "m\u1EA1nh m\u1EBD", pos: "adj", level: "A1" },
      { word: "warm", ipa: "/w\u0254\u02D0m/", meaning: "\u1EA5m \xE1p", pos: "adj", level: "A1" },
      { word: "listen", ipa: "/\u02C8l\u026As.\u0259n/", meaning: "l\u1EAFng nghe", pos: "v", level: "A1" },
      { word: "write", ipa: "/ra\u026At/", meaning: "vi\u1EBFt ch\u1EEF", pos: "v", level: "A1" },
      { word: "sleep", ipa: "/sli\u02D0p/", meaning: "\u0111i ng\u1EE7", pos: "v", level: "A1" },
      { word: "smile", ipa: "/sma\u026Al/", meaning: "m\u1EC9m c\u01B0\u1EDDi", pos: "v", level: "A1" },
      { word: "travel", ipa: "/\u02C8tr\xE6v.\u0259l/", meaning: "du l\u1ECBch", pos: "v", level: "A1" },
      { word: "garden", ipa: "/\u02C8\u0261\u0251\u02D0.d\u0259n/", meaning: "khu v\u01B0\u1EDDn", pos: "n", level: "A1" },
      { word: "window", ipa: "/\u02C8w\u026An.d\u0259\u028A/", meaning: "c\u1EEDa s\u1ED5", pos: "n", level: "A1" },
      { word: "river", ipa: "/\u02C8r\u026Av.\u0259r/", meaning: "d\xF2ng s\xF4ng", pos: "n", level: "A1" },
      { word: "music", ipa: "/\u02C8mju\u02D0.z\u026Ak/", meaning: "\xE2m nh\u1EA1c", pos: "n", level: "A1" },
      { word: "bread", ipa: "/bred/", meaning: "b\xE1nh m\xEC", pos: "n", level: "A1" },
      { word: "summer", ipa: "/\u02C8s\u028Cm.\u0259r/", meaning: "m\xF9a h\xE8", pos: "n", level: "A1" },
      { word: "cloudy", ipa: "/\u02C8kla\u028A.di/", meaning: "nhi\u1EC1u m\xE2y", pos: "adj", level: "A1" },
      { word: "ticket", ipa: "/\u02C8t\u026Ak.\u026At/", meaning: "t\u1EA5m v\xE9", pos: "n", level: "A1" },
      { word: "animal", ipa: "/\u02C8\xE6n.\u026A.m\u0259l/", meaning: "\u0111\u1ED9ng v\u1EADt", pos: "n", level: "A1" },
      { word: "banana", ipa: "/b\u0259\u02C8n\u0251\u02D0.n\u0259/", meaning: "qu\u1EA3 chu\u1ED1i", pos: "n", level: "A1" },
      { word: "basket", ipa: "/\u02C8b\u0251\u02D0.sk\u026At/", meaning: "c\xE1i gi\u1ECF", pos: "n", level: "A1" },
      { word: "bottle", ipa: "/\u02C8b\u0252t.\u0259l/", meaning: "c\xE1i chai", pos: "n", level: "A1" },
      { word: "camera", ipa: "/\u02C8k\xE6m.r\u0259/", meaning: "m\xE1y \u1EA3nh", pos: "n", level: "A1" },
      { word: "candle", ipa: "/\u02C8k\xE6n.d\u0259l/", meaning: "c\xE2y n\u1EBFn", pos: "n", level: "A1" },
      { word: "castle", ipa: "/\u02C8k\u0251\u02D0.s\u0259l/", meaning: "l\xE2u \u0111\xE0i", pos: "n", level: "A1" },
      { word: "cheese", ipa: "/t\u0283i\u02D0z/", meaning: "ph\xF4 mai", pos: "n", level: "A1" },
      { word: "circle", ipa: "/\u02C8s\u025C\u02D0.k\u0259l/", meaning: "h\xECnh tr\xF2n", pos: "n", level: "A1" },
      { word: "coffee", ipa: "/\u02C8k\u0252f.i/", meaning: "c\xE0 ph\xEA", pos: "n", level: "A1" },
      { word: "cookie", ipa: "/\u02C8k\u028Ak.i/", meaning: "b\xE1nh quy", pos: "n", level: "A1" },
      { word: "dinner", ipa: "/\u02C8d\u026An.\u0259r/", meaning: "b\u1EEFa t\u1ED1i", pos: "n", level: "A1" },
      { word: "doctor", ipa: "/\u02C8d\u0252k.t\u0259r/", meaning: "b\xE1c s\u0129", pos: "n", level: "A1" },
      { word: "flower", ipa: "/\u02C8fla\u028A.\u0259r/", meaning: "b\xF4ng hoa", pos: "n", level: "A1" },
      { word: "forest", ipa: "/\u02C8f\u0252r.\u026Ast/", meaning: "khu r\u1EEBng", pos: "n", level: "A1" },
      { word: "guitar", ipa: "/\u0261\u026A\u02C8t\u0251\u02D0r/", meaning: "\u0111\xE0n ghi-ta", pos: "n", level: "A1" },
      { word: "island", ipa: "/\u02C8a\u026A.l\u0259nd/", meaning: "h\xF2n \u0111\u1EA3o", pos: "n", level: "A1" },
      { word: "jacket", ipa: "/\u02C8d\u0292\xE6k.\u026At/", meaning: "\xE1o kho\xE1c", pos: "n", level: "A1" },
      { word: "market", ipa: "/\u02C8m\u0251\u02D0.k\u026At/", meaning: "khu ch\u1EE3", pos: "n", level: "A1" },
      { word: "mirror", ipa: "/\u02C8m\u026Ar.\u0259r/", meaning: "t\u1EA5m g\u01B0\u01A1ng", pos: "n", level: "A1" },
      { word: "orange", ipa: "/\u02C8\u0252r.\u026And\u0292/", meaning: "qu\u1EA3 cam", pos: "n", level: "A1" },
      { word: "pencil", ipa: "/\u02C8pen.s\u0259l/", meaning: "b\xFAt ch\xEC", pos: "n", level: "A1" },
      { word: "pillow", ipa: "/\u02C8p\u026Al.\u0259\u028A/", meaning: "c\xE1i g\u1ED1i", pos: "n", level: "A1" },
      { word: "planet", ipa: "/\u02C8pl\xE6n.\u026At/", meaning: "h\xE0nh tinh", pos: "n", level: "A1" },
      { word: "pocket", ipa: "/\u02C8p\u0252k.\u026At/", meaning: "t\xFAi \xE1o qu\u1EA7n", pos: "n", level: "A1" },
      { word: "rabbit", ipa: "/\u02C8r\xE6b.\u026At/", meaning: "con th\u1ECF", pos: "n", level: "A1" },
      { word: "silver", ipa: "/\u02C8s\u026Al.v\u0259r/", meaning: "m\xE0u b\u1EA1c", pos: "n", level: "A1" },
      { word: "winter", ipa: "/\u02C8w\u026An.t\u0259r/", meaning: "m\xF9a \u0111\xF4ng", pos: "n", level: "A1" },
      { word: "clever", ipa: "/\u02C8klev.\u0259r/", meaning: "th\xF4ng minh", pos: "adj", level: "A1" },
      { word: "gentle", ipa: "/\u02C8d\u0292en.t\u0259l/", meaning: "d\u1ECBu d\xE0ng", pos: "adj", level: "A1" },
      { word: "pretty", ipa: "/\u02C8pr\u026At.i/", meaning: "xinh \u0111\u1EB9p", pos: "adj", level: "A1" },
      { word: "thirsty", ipa: "/\u02C8\u03B8\u025C\u02D0.sti/", meaning: "kh\xE1t n\u01B0\u1EDBc", pos: "adj", level: "A1" },
      { word: "airport", ipa: "/\u02C8e\u0259.p\u0254\u02D0t/", meaning: "s\xE2n bay", pos: "n", level: "A1" },
      { word: "bedroom", ipa: "/\u02C8bed.ru\u02D0m/", meaning: "ph\xF2ng ng\u1EE7", pos: "n", level: "A1" },
      { word: "brother", ipa: "/\u02C8br\u028C\xF0.\u0259r/", meaning: "anh/em trai", pos: "n", level: "A1" },
      { word: "chicken", ipa: "/\u02C8t\u0283\u026Ak.\u026An/", meaning: "th\u1ECBt g\xE0", pos: "n", level: "A1" },
      { word: "country", ipa: "/\u02C8k\u028Cn.tri/", meaning: "\u0111\u1EA5t n\u01B0\u1EDBc", pos: "n", level: "A1" },
      { word: "evening", ipa: "/\u02C8i\u02D0v.n\u026A\u014B/", meaning: "bu\u1ED5i t\u1ED1i", pos: "n", level: "A1" },
      { word: "holiday", ipa: "/\u02C8h\u0252l.\u0259.de\u026A/", meaning: "k\u1EF3 ngh\u1EC9 l\u1EC5", pos: "n", level: "A1" },
      { word: "husband", ipa: "/\u02C8h\u028Cz.b\u0259nd/", meaning: "ng\u01B0\u1EDDi ch\u1ED3ng", pos: "n", level: "A1" },
      { word: "kitchen", ipa: "/\u02C8k\u026At\u0283.\u0259n/", meaning: "nh\xE0 b\u1EBFp", pos: "n", level: "A1" },
      { word: "library", ipa: "/\u02C8la\u026A.br\u0259r.i/", meaning: "th\u01B0 vi\u1EC7n", pos: "n", level: "A1" },
      { word: "mountain", ipa: "/\u02C8ma\u028An.t\u026An/", meaning: "ng\u1ECDn n\xFAi", pos: "n", level: "A1" },
      { word: "picture", ipa: "/\u02C8p\u026Ak.t\u0283\u0259r/", meaning: "b\u1EE9c tranh", pos: "n", level: "A1" },
      { word: "present", ipa: "/\u02C8prez.\u0259nt/", meaning: "m\xF3n qu\xE0", pos: "n", level: "A1" },
      { word: "station", ipa: "/\u02C8ste\u026A.\u0283\u0259n/", meaning: "nh\xE0 ga", pos: "n", level: "A1" },
      { word: "student", ipa: "/\u02C8stju\u02D0.d\u0259nt/", meaning: "h\u1ECDc sinh", pos: "n", level: "A1" },
      { word: "village", ipa: "/\u02C8v\u026Al.\u026Ad\u0292/", meaning: "ng\xF4i l\xE0ng", pos: "n", level: "A1" },
      { word: "weather", ipa: "/\u02C8we\xF0.\u0259r/", meaning: "th\u1EDDi ti\u1EBFt", pos: "n", level: "A1" },
      { word: "weekend", ipa: "/\u02CCwi\u02D0k\u02C8end/", meaning: "cu\u1ED1i tu\u1EA7n", pos: "n", level: "A1" },
      { word: "bicycle", ipa: "/\u02C8ba\u026A.s\u026A.k\u0259l/", meaning: "xe \u0111\u1EA1p", pos: "n", level: "A1" },
      { word: "blanket", ipa: "/\u02C8bl\xE6\u014B.k\u026At/", meaning: "c\xE1i ch\u0103n", pos: "n", level: "A1" },
      { word: "glasses", ipa: "/\u02C8\u0261l\u0251\u02D0.s\u026Az/", meaning: "m\u1EAFt k\xEDnh", pos: "n", level: "A1" },
      { word: "hospital", ipa: "/\u02C8h\u0252s.p\u026A.t\u0259l/", meaning: "b\u1EC7nh vi\u1EC7n", pos: "n", level: "A1" },
      { word: "umbrella", ipa: "/\u028Cm\u02C8brel.\u0259/", meaning: "c\xE2y d\xF9", pos: "n", level: "A1" },
      { word: "breakfast", ipa: "/\u02C8brek.f\u0259st/", meaning: "b\u1EEFa s\xE1ng", pos: "n", level: "A1" },
      { word: "daughter", ipa: "/\u02C8d\u0254\u02D0.t\u0259r/", meaning: "con g\xE1i", pos: "n", level: "A1" },
      { word: "elephant", ipa: "/\u02C8el.\u026A.f\u0259nt/", meaning: "con voi", pos: "n", level: "A1" },
      { word: "football", ipa: "/\u02C8f\u028At.b\u0254\u02D0l/", meaning: "b\xF3ng \u0111\xE1", pos: "n", level: "A1" },
      { word: "sandwich", ipa: "/\u02C8s\xE6n.w\u026Ad\u0292/", meaning: "b\xE1nh m\xEC k\u1EB9p", pos: "n", level: "A1" },
      { word: "tomato", ipa: "/t\u0259\u02C8m\u0251\u02D0.t\u0259\u028A/", meaning: "c\xE0 chua", pos: "n", level: "A1" },
      { word: "vegetable", ipa: "/\u02C8ved\u0292.t\u0259.b\u0259l/", meaning: "rau c\u1EE7", pos: "n", level: "A1" },
      { word: "answer", ipa: "/\u02C8\u0251\u02D0n.s\u0259r/", meaning: "tr\u1EA3 l\u1EDDi", pos: "v", level: "A1" },
      { word: "choose", ipa: "/t\u0283u\u02D0z/", meaning: "l\u1EF1a ch\u1ECDn", pos: "v", level: "A1" },
      { word: "dance", ipa: "/d\u0251\u02D0ns/", meaning: "nh\u1EA3y m\xFAa", pos: "v", level: "A1" },
      { word: "forget", ipa: "/f\u0259\u02C8\u0261et/", meaning: "qu\xEAn m\u1EA5t", pos: "v", level: "A1" },
      { word: "laugh", ipa: "/l\u0251\u02D0f/", meaning: "c\u01B0\u1EDDi l\u1EDBn", pos: "v", level: "A1" },
      { word: "remember", ipa: "/r\u026A\u02C8mem.b\u0259r/", meaning: "ghi nh\u1EDB", pos: "v", level: "A1" },
      { word: "famous", ipa: "/\u02C8fe\u026A.m\u0259s/", meaning: "n\u1ED5i ti\u1EBFng", pos: "adj", level: "A1" },
      { word: "friendly", ipa: "/\u02C8frend.li/", meaning: "th\xE2n thi\u1EC7n", pos: "adj", level: "A1" },
      { word: "heavy", ipa: "/\u02C8hev.i/", meaning: "n\u1EB7ng n\u1EC1", pos: "adj", level: "A1" },
      { word: "quiet", ipa: "/\u02C8kwa\u026A.\u0259t/", meaning: "y\xEAn t\u0129nh", pos: "adj", level: "A1" }
    ],
    A2: [
      { word: "journey", ipa: "/\u02C8d\u0292\u025C\u02D0.ni/", meaning: "chuy\u1EBFn h\xE0nh tr\xECnh", pos: "n", level: "A2" },
      { word: "weather", ipa: "/\u02C8we\xF0.\u0259r/", meaning: "th\u1EDDi ti\u1EBFt", pos: "n", level: "A2" },
      { word: "library", ipa: "/\u02C8la\u026A.br\u0259r.i/", meaning: "th\u01B0 vi\u1EC7n", pos: "n", level: "A2" },
      { word: "village", ipa: "/\u02C8v\u026Al.\u026Ad\u0292/", meaning: "ng\xF4i l\xE0ng", pos: "n", level: "A2" },
      { word: "airport", ipa: "/\u02C8e\u0259.p\u0254\u02D0t/", meaning: "s\xE2n bay", pos: "n", level: "A2" },
      { word: "message", ipa: "/\u02C8mes.\u026Ad\u0292/", meaning: "tin nh\u1EAFn", pos: "n", level: "A2" },
      { word: "bridge", ipa: "/br\u026Ad\u0292/", meaning: "c\xE2y c\u1EA7u", pos: "n", level: "A2" },
      { word: "kitchen", ipa: "/\u02C8k\u026At\u0283.\u0259n/", meaning: "nh\xE0 b\u1EBFp", pos: "n", level: "A2" },
      { word: "prepare", ipa: "/pr\u026A\u02C8pe\u0259r/", meaning: "chu\u1EA9n b\u1ECB", pos: "v", level: "A2" },
      { word: "explain", ipa: "/\u026Ak\u02C8sple\u026An/", meaning: "gi\u1EA3i th\xEDch", pos: "v", level: "A2" },
      { word: "borrow", ipa: "/\u02C8b\u0252r.\u0259\u028A/", meaning: "m\u01B0\u1EE3n t\u1EA1m", pos: "v", level: "A2" },
      { word: "decide", ipa: "/d\u026A\u02C8sa\u026Ad/", meaning: "quy\u1EBFt \u0111\u1ECBnh", pos: "v", level: "A2" },
      { word: "arrive", ipa: "/\u0259\u02C8ra\u026Av/", meaning: "\u0111\u1EBFn n\u01A1i", pos: "v", level: "A2" },
      { word: "protect", ipa: "/pr\u0259\u02C8tekt/", meaning: "b\u1EA3o v\u1EC7", pos: "v", level: "A2" },
      { word: "repair", ipa: "/r\u026A\u02C8pe\u0259r/", meaning: "s\u1EEDa ch\u1EEFa", pos: "v", level: "A2" },
      { word: "invite", ipa: "/\u026An\u02C8va\u026At/", meaning: "m\u1EDDi d\u1EF1", pos: "v", level: "A2" },
      { word: "polite", ipa: "/p\u0259\u02C8la\u026At/", meaning: "l\u1ECBch s\u1EF1", pos: "adj", level: "A2" },
      { word: "careful", ipa: "/\u02C8ke\u0259.f\u0259l/", meaning: "c\u1EA9n th\u1EADn", pos: "adj", level: "A2" },
      { word: "famous", ipa: "/\u02C8fe\u026A.m\u0259s/", meaning: "n\u1ED5i ti\u1EBFng", pos: "adj", level: "A2" },
      { word: "crowded", ipa: "/\u02C8kra\u028A.d\u026Ad/", meaning: "\u0111\xF4ng \u0111\xFAc", pos: "adj", level: "A2" },
      { word: "ancient", ipa: "/\u02C8e\u026An.\u0283\u0259nt/", meaning: "c\u1ED5 \u0111\u1EA1i", pos: "adj", level: "A2" },
      { word: "healthy", ipa: "/\u02C8hel.\u03B8i/", meaning: "kh\u1ECFe m\u1EA1nh", pos: "adj", level: "A2" },
      { word: "modern", ipa: "/\u02C8m\u0252d.\u0259n/", meaning: "hi\u1EC7n \u0111\u1EA1i", pos: "adj", level: "A2" },
      { word: "quiet", ipa: "/\u02C8kwa\u026A.\u0259t/", meaning: "y\xEAn t\u0129nh", pos: "adj", level: "A2" },
      { word: "concert", ipa: "/\u02C8k\u0252n.s\u0259t/", meaning: "bu\u1ED5i h\xF2a nh\u1EA1c", pos: "n", level: "A2" },
      { word: "luggage", ipa: "/\u02C8l\u028C\u0261.\u026Ad\u0292/", meaning: "h\xE0nh l\xFD", pos: "n", level: "A2" },
      { word: "present", ipa: "/\u02C8prez.\u0259nt/", meaning: "m\xF3n qu\xE0", pos: "n", level: "A2" },
      { word: "hobby", ipa: "/\u02C8h\u0252b.i/", meaning: "s\u1EDF th\xEDch", pos: "n", level: "A2" },
      { word: "address", ipa: "/\u0259\u02C8dres/", meaning: "\u0111\u1ECBa ch\u1EC9", pos: "n", level: "A2" },
      { word: "bicycle", ipa: "/\u02C8ba\u026A.s\u026A.k\u0259l/", meaning: "xe \u0111\u1EA1p", pos: "n", level: "A2" },
      { word: "blanket", ipa: "/\u02C8bl\xE6\u014B.k\u026At/", meaning: "c\xE1i ch\u0103n", pos: "n", level: "A2" },
      { word: "captain", ipa: "/\u02C8k\xE6p.t\u026An/", meaning: "\u0111\u1ED9i tr\u01B0\u1EDFng", pos: "n", level: "A2" },
      { word: "century", ipa: "/\u02C8sen.t\u0283\u0259r.i/", meaning: "th\u1EBF k\u1EF7", pos: "n", level: "A2" },
      { word: "chapter", ipa: "/\u02C8t\u0283\xE6p.t\u0259r/", meaning: "ch\u01B0\u01A1ng s\xE1ch", pos: "n", level: "A2" },
      { word: "climate", ipa: "/\u02C8kla\u026A.m\u0259t/", meaning: "kh\xED h\u1EADu", pos: "n", level: "A2" },
      { word: "collect", ipa: "/k\u0259\u02C8lekt/", meaning: "s\u01B0u t\u1EA7m", pos: "v", level: "A2" },
      { word: "compare", ipa: "/k\u0259m\u02C8pe\u0259r/", meaning: "so s\xE1nh", pos: "v", level: "A2" },
      { word: "connect", ipa: "/k\u0259\u02C8nekt/", meaning: "k\u1EBFt n\u1ED1i", pos: "v", level: "A2" },
      { word: "deliver", ipa: "/d\u026A\u02C8l\u026Av.\u0259r/", meaning: "giao h\xE0ng", pos: "v", level: "A2" },
      { word: "dessert", ipa: "/d\u026A\u02C8z\u025C\u02D0t/", meaning: "m\xF3n tr\xE1ng mi\u1EC7ng", pos: "n", level: "A2" },
      { word: "diamond", ipa: "/\u02C8da\u026A\u0259.m\u0259nd/", meaning: "kim c\u01B0\u01A1ng", pos: "n", level: "A2" },
      { word: "dolphin", ipa: "/\u02C8d\u0252l.f\u026An/", meaning: "c\xE1 heo", pos: "n", level: "A2" },
      { word: "factory", ipa: "/\u02C8f\xE6k.t\u0259r.i/", meaning: "nh\xE0 m\xE1y", pos: "n", level: "A2" },
      { word: "feather", ipa: "/\u02C8fe\xF0.\u0259r/", meaning: "l\xF4ng v\u0169", pos: "n", level: "A2" },
      { word: "foreign", ipa: "/\u02C8f\u0252r.\u0259n/", meaning: "n\u01B0\u1EDBc ngo\xE0i", pos: "adj", level: "A2" },
      { word: "harbour", ipa: "/\u02C8h\u0251\u02D0.b\u0259r/", meaning: "b\u1EBFn c\u1EA3ng", pos: "n", level: "A2" },
      { word: "harvest", ipa: "/\u02C8h\u0251\u02D0.v\u026Ast/", meaning: "m\xF9a thu ho\u1EA1ch", pos: "n", level: "A2" },
      { word: "imagine", ipa: "/\u026A\u02C8m\xE6d\u0292.\u026An/", meaning: "t\u01B0\u1EDFng t\u01B0\u1EE3ng", pos: "v", level: "A2" },
      { word: "lantern", ipa: "/\u02C8l\xE6n.t\u0259n/", meaning: "\u0111\xE8n l\u1ED3ng", pos: "n", level: "A2" },
      { word: "measure", ipa: "/\u02C8me\u0292.\u0259r/", meaning: "\u0111o l\u01B0\u1EDDng", pos: "v", level: "A2" },
      { word: "mystery", ipa: "/\u02C8m\u026As.t\u0259r.i/", meaning: "\u0111i\u1EC1u b\xED \u1EA9n", pos: "n", level: "A2" },
      { word: "orchard", ipa: "/\u02C8\u0254\u02D0.t\u0283\u0259d/", meaning: "v\u01B0\u1EDDn c\xE2y \u0103n qu\u1EA3", pos: "n", level: "A2" },
      { word: "painter", ipa: "/\u02C8pe\u026An.t\u0259r/", meaning: "h\u1ECDa s\u0129", pos: "n", level: "A2" },
      { word: "partner", ipa: "/\u02C8p\u0251\u02D0t.n\u0259r/", meaning: "b\u1EA1n \u0111\u1ED3ng h\xE0nh", pos: "n", level: "A2" },
      { word: "promise", ipa: "/\u02C8pr\u0252m.\u026As/", meaning: "l\u1EDDi h\u1EE9a", pos: "n", level: "A2" },
      { word: "rainbow", ipa: "/\u02C8re\u026An.b\u0259\u028A/", meaning: "c\u1EA7u v\u1ED3ng", pos: "n", level: "A2" },
      { word: "receipt", ipa: "/r\u026A\u02C8si\u02D0t/", meaning: "h\xF3a \u0111\u01A1n", pos: "n", level: "A2" },
      { word: "silence", ipa: "/\u02C8sa\u026A.l\u0259ns/", meaning: "s\u1EF1 im l\u1EB7ng", pos: "n", level: "A2" },
      { word: "sunrise", ipa: "/\u02C8s\u028Cn.ra\u026Az/", meaning: "b\xECnh minh", pos: "n", level: "A2" },
      { word: "whisper", ipa: "/\u02C8w\u026As.p\u0259r/", meaning: "th\xEC th\u1EA7m", pos: "v", level: "A2" },
      { word: "adventure", ipa: "/\u0259d\u02C8ven.t\u0283\u0259r/", meaning: "cu\u1ED9c phi\xEAu l\u01B0u", pos: "n", level: "A2" },
      { word: "apartment", ipa: "/\u0259\u02C8p\u0251\u02D0t.m\u0259nt/", meaning: "c\u0103n h\u1ED9", pos: "n", level: "A2" },
      { word: "backpack", ipa: "/\u02C8b\xE6k.p\xE6k/", meaning: "ba l\xF4", pos: "n", level: "A2" },
      { word: "calendar", ipa: "/\u02C8k\xE6l.\u0259n.d\u0259r/", meaning: "t\u1EDD l\u1ECBch", pos: "n", level: "A2" },
      { word: "celebrate", ipa: "/\u02C8sel.\u0259.bre\u026At/", meaning: "\u0103n m\u1EEBng", pos: "v", level: "A2" },
      { word: "champion", ipa: "/\u02C8t\u0283\xE6m.pi.\u0259n/", meaning: "nh\xE0 v\xF4 \u0111\u1ECBch", pos: "n", level: "A2" },
      { word: "chocolate", ipa: "/\u02C8t\u0283\u0252k.l\u0259t/", meaning: "s\xF4-c\xF4-la", pos: "n", level: "A2" },
      { word: "comfortable", ipa: "/\u02C8k\u028Cm.f\u0259.t\u0259.b\u0259l/", meaning: "tho\u1EA3i m\xE1i", pos: "adj", level: "A2" },
      { word: "customer", ipa: "/\u02C8k\u028Cs.t\u0259.m\u0259r/", meaning: "kh\xE1ch h\xE0ng", pos: "n", level: "A2" },
      { word: "dangerous", ipa: "/\u02C8de\u026An.d\u0292\u0259r.\u0259s/", meaning: "nguy hi\u1EC3m", pos: "adj", level: "A2" },
      { word: "delicious", ipa: "/d\u026A\u02C8l\u026A\u0283.\u0259s/", meaning: "ngon mi\u1EC7ng", pos: "adj", level: "A2" },
      { word: "describe", ipa: "/d\u026A\u02C8skra\u026Ab/", meaning: "mi\xEAu t\u1EA3", pos: "v", level: "A2" },
      { word: "discover", ipa: "/d\u026A\u02C8sk\u028Cv.\u0259r/", meaning: "kh\xE1m ph\xE1", pos: "v", level: "A2" },
      { word: "engineer", ipa: "/\u02CCen.d\u0292\u026A\u02C8n\u026A\u0259r/", meaning: "k\u1EF9 s\u01B0", pos: "n", level: "A2" },
      { word: "envelope", ipa: "/\u02C8en.v\u0259.l\u0259\u028Ap/", meaning: "phong b\xEC", pos: "n", level: "A2" },
      { word: "exciting", ipa: "/\u026Ak\u02C8sa\u026A.t\u026A\u014B/", meaning: "h\xE0o h\u1EE9ng", pos: "adj", level: "A2" },
      { word: "festival", ipa: "/\u02C8fes.t\u026A.v\u0259l/", meaning: "l\u1EC5 h\u1ED9i", pos: "n", level: "A2" },
      { word: "furniture", ipa: "/\u02C8f\u025C\u02D0.n\u026A.t\u0283\u0259r/", meaning: "\u0111\u1ED3 n\u1ED9i th\u1EA5t", pos: "n", level: "A2" },
      { word: "generous", ipa: "/\u02C8d\u0292en.\u0259r.\u0259s/", meaning: "h\xE0o ph\xF3ng", pos: "adj", level: "A2" },
      { word: "handsome", ipa: "/\u02C8h\xE6n.s\u0259m/", meaning: "\u0111\u1EB9p trai", pos: "adj", level: "A2" },
      { word: "improve", ipa: "/\u026Am\u02C8pru\u02D0v/", meaning: "c\u1EA3i thi\u1EC7n", pos: "v", level: "A2" },
      { word: "include", ipa: "/\u026An\u02C8klu\u02D0d/", meaning: "bao g\u1ED3m", pos: "v", level: "A2" },
      { word: "journal", ipa: "/\u02C8d\u0292\u025C\u02D0.n\u0259l/", meaning: "nh\u1EADt k\xFD", pos: "n", level: "A2" },
      { word: "medicine", ipa: "/\u02C8med.\u026A.s\u0259n/", meaning: "thu\u1ED1c men", pos: "n", level: "A2" },
      { word: "neighbour", ipa: "/\u02C8ne\u026A.b\u0259r/", meaning: "h\xE0ng x\xF3m", pos: "n", level: "A2" },
      { word: "organize", ipa: "/\u02C8\u0254\u02D0.\u0261\u0259n.a\u026Az/", meaning: "t\u1ED5 ch\u1EE9c", pos: "v", level: "A2" },
      { word: "passenger", ipa: "/\u02C8p\xE6s.\u0259n.d\u0292\u0259r/", meaning: "h\xE0nh kh\xE1ch", pos: "n", level: "A2" },
      { word: "passport", ipa: "/\u02C8p\u0251\u02D0s.p\u0254\u02D0t/", meaning: "h\u1ED9 chi\u1EBFu", pos: "n", level: "A2" },
      { word: "pleasant", ipa: "/\u02C8plez.\u0259nt/", meaning: "d\u1EC5 ch\u1ECBu", pos: "adj", level: "A2" },
      { word: "practice", ipa: "/\u02C8pr\xE6k.t\u026As/", meaning: "luy\u1EC7n t\u1EADp", pos: "v", level: "A2" },
      { word: "schedule", ipa: "/\u02C8\u0283ed.ju\u02D0l/", meaning: "l\u1ECBch tr\xECnh", pos: "n", level: "A2" },
      { word: "shoulder", ipa: "/\u02C8\u0283\u0259\u028Al.d\u0259r/", meaning: "b\u1EDD vai", pos: "n", level: "A2" },
      { word: "stranger", ipa: "/\u02C8stre\u026An.d\u0292\u0259r/", meaning: "ng\u01B0\u1EDDi l\u1EA1", pos: "n", level: "A2" },
      { word: "suitcase", ipa: "/\u02C8su\u02D0t.ke\u026As/", meaning: "va-li", pos: "n", level: "A2" },
      { word: "surprise", ipa: "/s\u0259\u02C8pra\u026Az/", meaning: "s\u1EF1 b\u1EA5t ng\u1EDD", pos: "n", level: "A2" },
      { word: "treasure", ipa: "/\u02C8tre\u0292.\u0259r/", meaning: "kho b\xE1u", pos: "n", level: "A2" },
      { word: "umbrella", ipa: "/\u028Cm\u02C8brel.\u0259/", meaning: "chi\u1EBFc \xF4", pos: "n", level: "A2" },
      { word: "vacation", ipa: "/ve\u026A\u02C8ke\u026A.\u0283\u0259n/", meaning: "k\u1EF3 ngh\u1EC9", pos: "n", level: "A2" },
      { word: "volunteer", ipa: "/\u02CCv\u0252l.\u0259n\u02C8t\u026A\u0259r/", meaning: "t\xECnh nguy\u1EC7n vi\xEAn", pos: "n", level: "A2" },
      { word: "wonderful", ipa: "/\u02C8w\u028Cn.d\u0259.f\u0259l/", meaning: "tuy\u1EC7t v\u1EDDi", pos: "adj", level: "A2" }
    ],
    B1: [
      {
        word: "achieve",
        ipa: "/\u0259\u02C8t\u0283i\u02D0v/",
        meaning: "\u0111\u1EA1t \u0111\u01B0\u1EE3c",
        pos: "v",
        level: "B1",
        synonym: "accomplish",
        antonym: "fail",
        blankSentence: "She worked hard to ___ her dream of becoming a doctor."
      },
      {
        word: "courage",
        ipa: "/\u02C8k\u028Cr.\u026Ad\u0292/",
        meaning: "l\xF2ng d\u0169ng c\u1EA3m",
        pos: "n",
        level: "B1",
        synonym: "bravery",
        antonym: "fear",
        blankSentence: "It takes real ___ to speak in front of a huge crowd."
      },
      {
        word: "improve",
        ipa: "/\u026Am\u02C8pru\u02D0v/",
        meaning: "c\u1EA3i thi\u1EC7n",
        pos: "v",
        level: "B1",
        synonym: "enhance",
        antonym: "worsen",
        blankSentence: "Daily practice will quickly ___ your English speaking skills."
      },
      {
        word: "reliable",
        ipa: "/r\u026A\u02C8la\u026A.\u0259.b\u0259l/",
        meaning: "\u0111\xE1ng tin c\u1EADy",
        pos: "adj",
        level: "B1",
        synonym: "trustworthy",
        antonym: "unreliable",
        blankSentence: "Minh is a very ___ teammate who never misses a deadline."
      },
      {
        word: "generous",
        ipa: "/\u02C8d\u0292en.\u0259r.\u0259s/",
        meaning: "h\xE0o ph\xF3ng",
        pos: "adj",
        level: "B1",
        synonym: "charitable",
        antonym: "selfish",
        blankSentence: "It was very ___ of you to share your lunch with everyone."
      },
      {
        word: "discover",
        ipa: "/d\u026A\u02C8sk\u028Cv.\u0259r/",
        meaning: "kh\xE1m ph\xE1",
        pos: "v",
        level: "B1",
        synonym: "uncover",
        antonym: "hide",
        blankSentence: "Explorers hope to ___ new species deep in the rainforest."
      },
      {
        word: "solution",
        ipa: "/s\u0259\u02C8lu\u02D0.\u0283\u0259n/",
        meaning: "gi\u1EA3i ph\xE1p",
        pos: "n",
        level: "B1",
        synonym: "answer",
        antonym: "problem",
        blankSentence: "We need a creative ___ to reduce plastic waste."
      },
      {
        word: "flexible",
        ipa: "/\u02C8flek.s\u0259.b\u0259l/",
        meaning: "linh ho\u1EA1t",
        pos: "adj",
        level: "B1",
        synonym: "adaptable",
        antonym: "rigid",
        blankSentence: "Our new work schedule is much more ___ than before."
      },
      {
        word: "challenge",
        ipa: "/\u02C8t\u0283\xE6l.\u026And\u0292/",
        meaning: "th\u1EED th\xE1ch",
        pos: "n",
        level: "B1",
        synonym: "obstacle",
        antonym: "ease",
        blankSentence: "Climbing that steep mountain was an exciting ___."
      },
      {
        word: "grateful",
        ipa: "/\u02C8\u0261re\u026At.f\u0259l/",
        meaning: "bi\u1EBFt \u01A1n",
        pos: "adj",
        level: "B1",
        synonym: "thankful",
        antonym: "ungrateful",
        blankSentence: "I am deeply ___ for all your kind support."
      },
      {
        word: "benefit",
        ipa: "/\u02C8ben.\u026A.f\u026At/",
        meaning: "l\u1EE3i \xEDch",
        pos: "n",
        level: "B1",
        synonym: "advantage",
        antonym: "drawback",
        blankSentence: "Regular exercise brings huge health ___ to everyone."
      },
      {
        word: "confident",
        ipa: "/\u02C8k\u0252n.f\u026A.d\u0259nt/",
        meaning: "t\u1EF1 tin",
        pos: "adj",
        level: "B1",
        synonym: "assured",
        antonym: "shy",
        blankSentence: "After rehearsing all week, she felt ___ on stage."
      },
      {
        word: "encourage",
        ipa: "/\u026An\u02C8k\u028Cr.\u026Ad\u0292/",
        meaning: "khuy\u1EBFn kh\xEDch",
        pos: "v",
        level: "B1",
        synonym: "motivate",
        antonym: "discourage",
        blankSentence: "Good teachers always ___ students to ask questions."
      },
      {
        word: "schedule",
        ipa: "/\u02C8\u0283ed\u0292.u\u02D0l/",
        meaning: "l\u1ECBch tr\xECnh",
        pos: "n",
        level: "B1",
        synonym: "timetable",
        blankSentence: "Check the train ___ before leaving for the station."
      },
      {
        word: "environment",
        ipa: "/\u026An\u02C8va\u026A.r\u0259n.m\u0259nt/",
        meaning: "m\xF4i tr\u01B0\u1EDDng",
        pos: "n",
        level: "B1",
        synonym: "surroundings",
        blankSentence: "Planting more trees helps protect the natural ___."
      },
      {
        word: "patient",
        ipa: "/\u02C8pe\u026A.\u0283\u0259nt/",
        meaning: "ki\xEAn nh\u1EABn",
        pos: "adj",
        level: "B1",
        synonym: "calm",
        antonym: "impatient",
        blankSentence: "Learning a new language requires you to stay ___."
      },
      {
        word: "avoid",
        ipa: "/\u0259\u02C8v\u0254\u026Ad/",
        meaning: "n\xE9 tr\xE1nh",
        pos: "v",
        level: "B1",
        synonym: "evade",
        antonym: "confront",
        blankSentence: "Leave early to ___ the heavy rush-hour traffic."
      },
      {
        word: "memory",
        ipa: "/\u02C8mem.\u0259r.i/",
        meaning: "k\xFD \u1EE9c",
        pos: "n",
        level: "B1",
        synonym: "recollection",
        blankSentence: "That summer trip remains my favorite childhood ___."
      },
      {
        word: "curious",
        ipa: "/\u02C8kj\u028A\u0259.ri.\u0259s/",
        meaning: "t\xF2 m\xF2",
        pos: "adj",
        level: "B1",
        synonym: "inquisitive",
        antonym: "indifferent",
        blankSentence: "Children are naturally ___ about how the stars shine."
      },
      {
        word: "volunteer",
        ipa: "/\u02CCv\u0252l.\u0259n\u02C8t\u026A\u0259r/",
        meaning: "t\xECnh nguy\u1EC7n vi\xEAn",
        pos: "n",
        level: "B1",
        synonym: "helper",
        blankSentence: "She joined the beach cleanup as a weekend ___."
      },
      {
        word: "tradition",
        ipa: "/tr\u0259\u02C8d\u026A\u0283.\u0259n/",
        meaning: "truy\u1EC1n th\u1ED1ng",
        pos: "n",
        level: "B1",
        synonym: "custom",
        blankSentence: "Making square cakes for Tet is a cherished family ___."
      },
      {
        word: "creative",
        ipa: "/kri\u02C8e\u026A.t\u026Av/",
        meaning: "s\xE1ng t\u1EA1o",
        pos: "adj",
        level: "B1",
        synonym: "imaginative",
        antonym: "boring",
        blankSentence: "His ___ poster design won first prize in the contest."
      },
      {
        word: "reduce",
        ipa: "/r\u026A\u02C8d\u0292u\u02D0s/",
        meaning: "c\u1EAFt gi\u1EA3m",
        pos: "v",
        level: "B1",
        synonym: "decrease",
        antonym: "increase",
        blankSentence: "Turning off unused lights helps ___ electricity bills."
      },
      {
        word: "voyage",
        ipa: "/\u02C8v\u0254\u026A.\u026Ad\u0292/",
        meaning: "chuy\u1EBFn h\u1EA3i tr\xECnh",
        pos: "n",
        level: "B1",
        synonym: "expedition",
        blankSentence: "The sailors prepared supplies for a long ocean ___."
      },
      {
        word: "organize",
        ipa: "/\u02C8\u0254\u02D0.\u0261\u0259n.a\u026Az/",
        meaning: "t\u1ED5 ch\u1EE9c",
        pos: "v",
        level: "B1",
        synonym: "arrange",
        antonym: "scatter",
        blankSentence: "Let us ___ a study group before the final exam."
      },
      {
        word: "compete",
        ipa: "/k\u0259m\u02C8pi\u02D0t/",
        meaning: "c\u1EA1nh tranh",
        pos: "v",
        level: "B1",
        synonym: "contend",
        blankSentence: "Athletes from thirty countries will ___ in the finals."
      },
      {
        word: "adapt",
        ipa: "/\u0259\u02C8d\xE6pt/",
        meaning: "th\xEDch nghi",
        pos: "v",
        level: "B1",
        synonym: "adjust",
        antonym: "resist",
        blankSentence: "Wild animals must ___ quickly when the climate shifts."
      },
      {
        word: "balance",
        ipa: "/\u02C8b\xE6l.\u0259ns/",
        meaning: "s\u1EF1 c\xE2n b\u1EB1ng",
        pos: "n",
        level: "B1",
        synonym: "equilibrium",
        antonym: "imbalance",
        blankSentence: "Try to keep a healthy ___ between study and rest."
      },
      {
        word: "celebrate",
        ipa: "/\u02C8sel.\u0259.bre\u026At/",
        meaning: "\u0103n m\u1EEBng",
        pos: "v",
        level: "B1",
        synonym: "commemorate",
        blankSentence: "The whole village gathered to ___ the harvest festival."
      },
      {
        word: "confirm",
        ipa: "/k\u0259n\u02C8f\u025C\u02D0m/",
        meaning: "x\xE1c nh\u1EADn",
        pos: "v",
        level: "B1",
        synonym: "verify",
        antonym: "deny",
        blankSentence: "Please reply to this email to ___ your attendance."
      },
      {
        word: "decorate",
        ipa: "/\u02C8dek.\u0259.re\u026At/",
        meaning: "trang tr\xED",
        pos: "v",
        level: "B1",
        synonym: "adorn",
        blankSentence: "We will ___ the classroom with colorful paper lanterns."
      },
      {
        word: "delighted",
        ipa: "/d\u026A\u02C8la\u026A.t\u026Ad/",
        meaning: "vui m\u1EEBng kh\xF4n xi\u1EBFt",
        pos: "adj",
        level: "B1",
        synonym: "thrilled",
        antonym: "disappointed",
        blankSentence: "She was ___ to receive a scholarship for art school."
      },
      {
        word: "depend",
        ipa: "/d\u026A\u02C8pend/",
        meaning: "ph\u1EE5 thu\u1ED9c v\xE0o",
        pos: "v",
        level: "B1",
        synonym: "rely",
        blankSentence: "Our picnic plans ___ on whether the sky stays clear."
      },
      {
        word: "develop",
        ipa: "/d\u026A\u02C8vel.\u0259p/",
        meaning: "ph\xE1t tri\u1EC3n",
        pos: "v",
        level: "B1",
        synonym: "evolve",
        antonym: "decline",
        blankSentence: "Reading every evening helps ___ a richer vocabulary."
      },
      {
        word: "effort",
        ipa: "/\u02C8ef.\u0259t/",
        meaning: "n\u1ED7 l\u1EF1c",
        pos: "n",
        level: "B1",
        synonym: "endeavor",
        blankSentence: "Winning the tournament took months of steady ___."
      },
      {
        word: "explore",
        ipa: "/\u026Ak\u02C8spl\u0254\u02D0r/",
        meaning: "th\xE1m hi\u1EC3m",
        pos: "v",
        level: "B1",
        synonym: "investigate",
        blankSentence: "Let us ___ the hidden trails behind the old castle."
      },
      {
        word: "forecast",
        ipa: "/\u02C8f\u0254\u02D0.k\u0251\u02D0st/",
        meaning: "d\u1EF1 b\xE1o",
        pos: "n",
        level: "B1",
        synonym: "prediction",
        blankSentence: "According to the weather ___, it will be sunny tomorrow."
      },
      {
        word: "freedom",
        ipa: "/\u02C8fri\u02D0.d\u0259m/",
        meaning: "s\u1EF1 t\u1EF1 do",
        pos: "n",
        level: "B1",
        synonym: "liberty",
        antonym: "captivity",
        blankSentence: "Birds soaring high above the hills symbolize ___."
      },
      {
        word: "habit",
        ipa: "/\u02C8h\xE6b.\u026At/",
        meaning: "th\xF3i quen",
        pos: "n",
        level: "B1",
        synonym: "routine",
        blankSentence: "Drinking water right after waking up is a great ___."
      },
      {
        word: "honest",
        ipa: "/\u02C8\u0252n.\u026Ast/",
        meaning: "trung th\u1EF1c",
        pos: "adj",
        level: "B1",
        synonym: "sincere",
        antonym: "dishonest",
        blankSentence: "Everyone respects an ___ friend who tells the truth."
      },
      {
        word: "inspire",
        ipa: "/\u026An\u02C8spa\u026A\u0259r/",
        meaning: "truy\u1EC1n c\u1EA3m h\u1EE9ng",
        pos: "v",
        level: "B1",
        synonym: "uplift",
        blankSentence: "Great stories can ___ young readers to dream big."
      },
      {
        word: "manage",
        ipa: "/\u02C8m\xE6n.\u026Ad\u0292/",
        meaning: "qu\u1EA3n l\xFD xoay x\u1EDF",
        pos: "v",
        level: "B1",
        synonym: "handle",
        blankSentence: "A clear checklist helps you ___ busy exam weeks."
      },
      {
        word: "notice",
        ipa: "/\u02C8n\u0259\u028A.t\u026As/",
        meaning: "nh\u1EADn th\u1EA5y",
        pos: "v",
        level: "B1",
        synonym: "observe",
        antonym: "ignore",
        blankSentence: "Did you ___ the glowing runes on the stone golem?"
      },
      {
        word: "opinion",
        ipa: "/\u0259\u02C8p\u026An.j\u0259n/",
        meaning: "\xFD ki\u1EBFn quan \u0111i\u1EC3m",
        pos: "n",
        level: "B1",
        synonym: "view",
        blankSentence: "We should listen politely to every teammate\u2019s ___."
      },
      {
        word: "perform",
        ipa: "/p\u0259\u02C8f\u0254\u02D0m/",
        meaning: "bi\u1EC3u di\u1EC5n th\u1EF1c hi\u1EC7n",
        pos: "v",
        level: "B1",
        synonym: "execute",
        blankSentence: "The school band will ___ three songs at the festival."
      },
      {
        word: "predict",
        ipa: "/pr\u026A\u02C8d\u026Akt/",
        meaning: "d\u1EF1 \u0111o\xE1n",
        pos: "v",
        level: "B1",
        synonym: "foresee",
        blankSentence: "It is hard to ___ which team will win the championship."
      },
      {
        word: "progress",
        ipa: "/\u02C8pr\u0259\u028A.\u0261res/",
        meaning: "s\u1EF1 ti\u1EBFn b\u1ED9",
        pos: "n",
        level: "B1",
        synonym: "advancement",
        antonym: "regression",
        blankSentence: "You have made impressive ___ in English this month."
      },
      {
        word: "purpose",
        ipa: "/\u02C8p\u025C\u02D0.p\u0259s/",
        meaning: "m\u1EE5c \u0111\xEDch",
        pos: "n",
        level: "B1",
        synonym: "goal",
        blankSentence: "The main ___ of this game is to master new words."
      },
      {
        word: "respect",
        ipa: "/r\u026A\u02C8spekt/",
        meaning: "s\u1EF1 t\xF4n tr\u1ECDng",
        pos: "n",
        level: "B1",
        synonym: "esteem",
        antonym: "disrespect",
        blankSentence: "True champions show ___ to both allies and rivals."
      },
      {
        word: "support",
        ipa: "/s\u0259\u02C8p\u0254\u02D0t/",
        meaning: "h\u1ED7 tr\u1EE3 \u1EE7ng h\u1ED9",
        pos: "v",
        level: "B1",
        synonym: "assist",
        antonym: "oppose",
        blankSentence: "Good friends always ___ each other through tough times."
      },
      {
        word: "survive",
        ipa: "/s\u0259\u02C8va\u026Av/",
        meaning: "s\u1ED1ng s\xF3t v\u01B0\u1EE3t qua",
        pos: "v",
        level: "B1",
        synonym: "endure",
        antonym: "perish",
        blankSentence: "Desert plants can ___ for months with very little rain."
      },
      {
        word: "talent",
        ipa: "/\u02C8t\xE6l.\u0259nt/",
        meaning: "t\xE0i n\u0103ng",
        pos: "n",
        level: "B1",
        synonym: "gift",
        blankSentence: "She showed a remarkable ___ for painting clay models."
      },
      {
        word: "unique",
        ipa: "/ju\u02D0\u02C8ni\u02D0k/",
        meaning: "\u0111\u1ED9c \u0111\xE1o duy nh\u1EA5t",
        pos: "adj",
        level: "B1",
        synonym: "distinctive",
        antonym: "ordinary",
        blankSentence: "Each warrior class has a ___ weapon and ultimate skill."
      },
      {
        word: "wisdom",
        ipa: "/\u02C8w\u026Az.d\u0259m/",
        meaning: "s\u1EF1 kh\xF4n ngoan",
        pos: "n",
        level: "B1",
        synonym: "insight",
        antonym: "folly",
        blankSentence: "Grandfather shared his ___ through classic folk tales."
      }
    ],
    B2: [
      {
        word: "ambitious",
        ipa: "/\xE6m\u02C8b\u026A\u0283.\u0259s/",
        meaning: "\u0111\u1EA7y tham v\u1ECDng",
        pos: "adj",
        level: "B2",
        synonym: "driven",
        antonym: "complacent",
        blankSentence: "The studio announced an ___ plan to build a green city."
      },
      {
        word: "perspective",
        ipa: "/p\u0259\u02C8spek.t\u026Av/",
        meaning: "g\xF3c nh\xECn",
        pos: "n",
        level: "B2",
        synonym: "viewpoint",
        blankSentence: "Traveling abroad gave her a fresh ___ on daily life."
      },
      {
        word: "resilient",
        ipa: "/r\u026A\u02C8z\u026Al.j\u0259nt/",
        meaning: "ki\xEAn c\u01B0\u1EDDng",
        pos: "adj",
        level: "B2",
        synonym: "tough",
        antonym: "fragile",
        blankSentence: "A ___ team bounces back quickly after any setback."
      },
      {
        word: "negotiate",
        ipa: "/n\u0259\u02C8\u0261\u0259\u028A.\u0283i.e\u026At/",
        meaning: "\u0111\xE0m ph\xE1n",
        pos: "v",
        level: "B2",
        synonym: "bargain",
        blankSentence: "Both sides met to ___ a fair trade agreement."
      },
      {
        word: "substantial",
        ipa: "/s\u0259b\u02C8st\xE6n.\u0283\u0259l/",
        meaning: "\u0111\xE1ng k\u1EC3",
        pos: "adj",
        level: "B2",
        synonym: "significant",
        antonym: "trivial",
        blankSentence: "The charity received a ___ donation for the new school."
      },
      {
        word: "inevitable",
        ipa: "/\u026A\u02C8nev.\u026A.t\u0259.b\u0259l/",
        meaning: "kh\xF4ng th\u1EC3 tr\xE1nh kh\u1ECFi",
        pos: "adj",
        level: "B2",
        synonym: "unavoidable",
        antonym: "preventable",
        blankSentence: "With dark clouds gathering, rain seemed completely ___."
      },
      {
        word: "collaborate",
        ipa: "/k\u0259\u02C8l\xE6b.\u0259.re\u026At/",
        meaning: "h\u1EE3p t\xE1c",
        pos: "v",
        level: "B2",
        synonym: "cooperate",
        antonym: "oppose",
        blankSentence: "Designers and engineers ___ closely on every prototype."
      },
      {
        word: "efficient",
        ipa: "/\u026A\u02C8f\u026A\u0283.\u0259nt/",
        meaning: "hi\u1EC7u qu\u1EA3 cao",
        pos: "adj",
        level: "B2",
        synonym: "productive",
        antonym: "wasteful",
        blankSentence: "Electric buses are a cleaner and more ___ way to commute."
      },
      {
        word: "consequence",
        ipa: "/\u02C8k\u0252n.s\u026A.kw\u0259ns/",
        meaning: "h\u1EC7 qu\u1EA3",
        pos: "n",
        level: "B2",
        synonym: "outcome",
        antonym: "cause",
        blankSentence: "Skipping sleep has a serious ___ on your focus."
      },
      {
        word: "innovative",
        ipa: "/\u02C8\u026An.\u0259.v\u0259.t\u026Av/",
        meaning: "\u0111\u1ED5i m\u1EDBi s\xE1ng t\u1EA1o",
        pos: "adj",
        level: "B2",
        synonym: "groundbreaking",
        antonym: "outdated",
        blankSentence: "Their ___ solar backpack charges phones while hiking."
      },
      {
        word: "evaluate",
        ipa: "/\u026A\u02C8v\xE6l.ju.e\u026At/",
        meaning: "\u0111\xE1nh gi\xE1",
        pos: "v",
        level: "B2",
        synonym: "assess",
        blankSentence: "Judges will ___ each project based on clarity and impact."
      },
      {
        word: "authentic",
        ipa: "/\u0254\u02D0\u02C8\u03B8en.t\u026Ak/",
        meaning: "ch\xE2n th\u1EF1c",
        pos: "adj",
        level: "B2",
        synonym: "genuine",
        antonym: "fake",
        blankSentence: "The market is famous for its ___ traditional street food."
      },
      {
        word: "strategy",
        ipa: "/\u02C8str\xE6t.\u0259.d\u0292i/",
        meaning: "chi\u1EBFn l\u01B0\u1EE3c",
        pos: "n",
        level: "B2",
        synonym: "tactic",
        blankSentence: "Our coach prepared a clever ___ for the second half."
      },
      {
        word: "accelerate",
        ipa: "/\u0259k\u02C8sel.\u0259.re\u026At/",
        meaning: "t\u0103ng t\u1ED1c",
        pos: "v",
        level: "B2",
        synonym: "speed up",
        antonym: "decelerate",
        blankSentence: "New software tools can ___ the entire animation workflow."
      },
      {
        word: "vulnerable",
        ipa: "/\u02C8v\u028Cl.n\u0259r.\u0259.b\u0259l/",
        meaning: "d\u1EC5 t\u1ED5n th\u01B0\u01A1ng",
        pos: "adj",
        level: "B2",
        synonym: "exposed",
        antonym: "invincible",
        blankSentence: "Coastal reefs are ___ to rising ocean temperatures."
      },
      {
        word: "comprehend",
        ipa: "/\u02CCk\u0252m.pr\u026A\u02C8hend/",
        meaning: "th\u1EA5u hi\u1EC3u",
        pos: "v",
        level: "B2",
        synonym: "understand",
        antonym: "misunderstand",
        blankSentence: "It took a moment to ___ the full scale of the discovery."
      },
      {
        word: "sustainable",
        ipa: "/s\u0259\u02C8ste\u026A.n\u0259.b\u0259l/",
        meaning: "b\u1EC1n v\u1EEFng",
        pos: "adj",
        level: "B2",
        synonym: "eco-friendly",
        antonym: "harmful",
        blankSentence: "Bamboo is a fast-growing and ___ building material."
      },
      {
        word: "emphasize",
        ipa: "/\u02C8em.f\u0259.sa\u026Az/",
        meaning: "nh\u1EA5n m\u1EA1nh",
        pos: "v",
        level: "B2",
        synonym: "highlight",
        antonym: "downplay",
        blankSentence: "The speaker paused to ___ the key lesson of the story."
      },
      {
        word: "vivid",
        ipa: "/\u02C8v\u026Av.\u026Ad/",
        meaning: "s\u1ED1ng \u0111\u1ED9ng",
        pos: "adj",
        level: "B2",
        synonym: "vibrant",
        antonym: "dull",
        blankSentence: "The clay diorama uses ___ colors that pop off the screen."
      },
      {
        word: "hesitate",
        ipa: "/\u02C8hez.\u026A.te\u026At/",
        meaning: "do d\u1EF1",
        pos: "v",
        level: "B2",
        synonym: "waver",
        antonym: "proceed",
        blankSentence: "Do not ___ to ask if anything in the lesson is unclear."
      },
      {
        word: "persistent",
        ipa: "/p\u0259\u02C8s\u026As.t\u0259nt/",
        meaning: "ki\xEAn tr\xEC",
        pos: "adj",
        level: "B2",
        synonym: "determined",
        antonym: "quitting",
        blankSentence: "Her ___ effort finally unlocked the hardest level."
      },
      {
        word: "allocate",
        ipa: "/\u02C8\xE6l.\u0259.ke\u026At/",
        meaning: "ph\xE2n b\u1ED5",
        pos: "v",
        level: "B2",
        synonym: "assign",
        blankSentence: "The council will ___ extra funds to public libraries."
      },
      {
        word: "transform",
        ipa: "/tr\xE6ns\u02C8f\u0254\u02D0m/",
        meaning: "bi\u1EBFn \u0111\u1ED5i",
        pos: "v",
        level: "B2",
        synonym: "convert",
        antonym: "preserve",
        blankSentence: "Good lighting can ___ a simple sketch into magic."
      },
      {
        word: "scarce",
        ipa: "/ske\u0259s/",
        meaning: "khan hi\u1EBFm",
        pos: "adj",
        level: "B2",
        synonym: "rare",
        antonym: "abundant",
        blankSentence: "Fresh drinking water is ___ in arid desert regions."
      },
      {
        word: "versatile",
        ipa: "/\u02C8v\u025C\u02D0.s\u0259.ta\u026Al/",
        meaning: "\u0111a n\u0103ng",
        pos: "adj",
        level: "B2",
        synonym: "multipurpose",
        antonym: "limited",
        blankSentence: "The Paladin is a ___ hero skilled in defense and offense."
      },
      {
        word: "abundant",
        ipa: "/\u0259\u02C8b\u028Cn.d\u0259nt/",
        meaning: "d\u1ED3i d\xE0o phong ph\xFA",
        pos: "adj",
        level: "B2",
        synonym: "plentiful",
        antonym: "scarce",
        blankSentence: "Sunlight is ___ in tropical valleys throughout the year."
      },
      {
        word: "advocate",
        ipa: "/\u02C8\xE6d.v\u0259.ke\u026At/",
        meaning: "\u1EE7ng h\u1ED9 c\u1ED5 v\u0169",
        pos: "v",
        level: "B2",
        synonym: "champion",
        antonym: "oppose",
        blankSentence: "Many educators ___ learning vocabulary through playful duels."
      },
      {
        word: "clarify",
        ipa: "/\u02C8kl\xE6r.\u0259.fa\u026A/",
        meaning: "l\xE0m s\xE1ng t\u1ECF",
        pos: "v",
        level: "B2",
        synonym: "explain",
        antonym: "confuse",
        blankSentence: "Could you ___ the rules before the tournament begins?"
      },
      {
        word: "coherent",
        ipa: "/k\u0259\u028A\u02C8h\u026A\u0259.r\u0259nt/",
        meaning: "m\u1EA1ch l\u1EA1c ch\u1EB7t ch\u1EBD",
        pos: "adj",
        level: "B2",
        synonym: "logical",
        antonym: "chaotic",
        blankSentence: "Her essay presented a clear and ___ argument."
      },
      {
        word: "crucial",
        ipa: "/\u02C8kru\u02D0.\u0283\u0259l/",
        meaning: "then ch\u1ED1t t\u1ED1i quan tr\u1ECDng",
        pos: "adj",
        level: "B2",
        synonym: "vital",
        antonym: "minor",
        blankSentence: "Quick reflexes are ___ when facing a tower boss."
      },
      {
        word: "dedicate",
        ipa: "/\u02C8ded.\u026A.ke\u026At/",
        meaning: "c\u1ED1ng hi\u1EBFn d\xE0nh tr\u1ECDn",
        pos: "v",
        level: "B2",
        synonym: "devote",
        blankSentence: "He decided to ___ twenty minutes daily to English practice."
      },
      {
        word: "dilemma",
        ipa: "/d\u026A\u02C8lem.\u0259/",
        meaning: "t\xECnh hu\u1ED1ng ti\u1EBFn tho\xE1i l\u01B0\u1EE1ng nan",
        pos: "n",
        level: "B2",
        synonym: "predicament",
        blankSentence: "Choosing between two dream jobs was a tough ___."
      },
      {
        word: "diminish",
        ipa: "/d\u026A\u02C8m\u026An.\u026A\u0283/",
        meaning: "suy gi\u1EA3m thu nh\u1ECF",
        pos: "v",
        level: "B2",
        synonym: "lessen",
        antonym: "amplify",
        blankSentence: "A brief setback should never ___ your enthusiasm."
      },
      {
        word: "diverse",
        ipa: "/da\u026A\u02C8v\u025C\u02D0s/",
        meaning: "\u0111a d\u1EA1ng",
        pos: "adj",
        level: "B2",
        synonym: "varied",
        antonym: "uniform",
        blankSentence: "The tower features a ___ roster of fantasy challengers."
      },
      {
        word: "elaborate",
        ipa: "/\u026A\u02C8l\xE6b.\u0259r.\u0259t/",
        meaning: "c\xF4ng phu chi ti\u1EBFt",
        pos: "adj",
        level: "B2",
        synonym: "detailed",
        antonym: "simple",
        blankSentence: "The palace ceiling was covered in ___ golden murals."
      },
      {
        word: "emerge",
        ipa: "/\u026A\u02C8m\u025C\u02D0d\u0292/",
        meaning: "n\u1ED5i l\xEAn xu\u1EA5t hi\u1EC7n",
        pos: "v",
        level: "B2",
        synonym: "appear",
        antonym: "vanish",
        blankSentence: "A giant stone guardian began to ___ from the mist."
      },
      {
        word: "enhance",
        ipa: "/\u026An\u02C8h\u0251\u02D0ns/",
        meaning: "n\xE2ng cao t\u0103ng c\u01B0\u1EDDng",
        pos: "v",
        level: "B2",
        synonym: "boost",
        antonym: "weaken",
        blankSentence: "Sound effects dramatically ___ the feel of every strike."
      },
      {
        word: "feasible",
        ipa: "/\u02C8fi\u02D0.z\u0259.b\u0259l/",
        meaning: "kh\u1EA3 thi",
        pos: "adj",
        level: "B2",
        synonym: "viable",
        antonym: "impossible",
        blankSentence: "With good teamwork, finishing by Friday is completely ___."
      },
      {
        word: "fluctuate",
        ipa: "/\u02C8fl\u028Ck.t\u0283u.e\u026At/",
        meaning: "dao \u0111\u1ED9ng bi\u1EBFn \u0111\u1ED9ng",
        pos: "v",
        level: "B2",
        synonym: "vary",
        antonym: "stabilize",
        blankSentence: "Mountain temperatures can ___ sharply between noon and night."
      },
      {
        word: "hypothesis",
        ipa: "/ha\u026A\u02C8p\u0252\u03B8.\u0259.s\u026As/",
        meaning: "gi\u1EA3 thuy\u1EBFt",
        pos: "n",
        level: "B2",
        synonym: "theory",
        blankSentence: "Scientists designed an experiment to test their ___."
      },
      {
        word: "incentive",
        ipa: "/\u026An\u02C8sen.t\u026Av/",
        meaning: "\u0111\u1ED9ng l\u1EF1c khuy\u1EBFn kh\xEDch",
        pos: "n",
        level: "B2",
        synonym: "motivation",
        blankSentence: "Bonus coins give players an extra ___ to keep combos alive."
      },
      {
        word: "integrity",
        ipa: "/\u026An\u02C8te\u0261.r\u0259.ti/",
        meaning: "s\u1EF1 ch\xEDnh tr\u1EF1c",
        pos: "n",
        level: "B2",
        synonym: "honesty",
        antonym: "corruption",
        blankSentence: "A noble knight is admired for courage and ___."
      },
      {
        word: "momentum",
        ipa: "/m\u0259\u02C8men.t\u0259m/",
        meaning: "\u0111\xE0 ti\u1EBFn \u0111\u1ED9ng l\u1EF1c",
        pos: "n",
        level: "B2",
        synonym: "impetus",
        blankSentence: "Landing five fast answers built unstoppable ___."
      },
      {
        word: "obstacle",
        ipa: "/\u02C8\u0252b.st\u0259.k\u0259l/",
        meaning: "ch\u01B0\u1EDBng ng\u1EA1i v\u1EADt",
        pos: "n",
        level: "B2",
        synonym: "barrier",
        blankSentence: "Every ___ on the climb makes the victory sweeter."
      },
      {
        word: "perceive",
        ipa: "/p\u0259\u02C8si\u02D0v/",
        meaning: "c\u1EA3m nh\u1EADn nh\u1EADn th\u1EE9c",
        pos: "v",
        level: "B2",
        synonym: "sense",
        blankSentence: "Different cultures ___ symbols and colors in unique ways."
      },
      {
        word: "profound",
        ipa: "/pr\u0259\u02C8fa\u028And/",
        meaning: "s\xE2u s\u1EAFc l\u1EDBn lao",
        pos: "adj",
        level: "B2",
        synonym: "deep",
        antonym: "superficial",
        blankSentence: "A single great mentor can have a ___ effect on a student."
      },
      {
        word: "reluctant",
        ipa: "/r\u026A\u02C8l\u028Ck.t\u0259nt/",
        meaning: "mi\u1EC5n c\u01B0\u1EE1ng do d\u1EF1",
        pos: "adj",
        level: "B2",
        synonym: "unwilling",
        antonym: "eager",
        blankSentence: "He was ___ to leave the cozy campsite at dawn."
      },
      {
        word: "rigorous",
        ipa: "/\u02C8r\u026A\u0261.\u0259r.\u0259s/",
        meaning: "nghi\xEAm ng\u1EB7t kh\u1EAFt khe",
        pos: "adj",
        level: "B2",
        synonym: "strict",
        antonym: "lenient",
        blankSentence: "Astronauts undergo ___ training before any space mission."
      },
      {
        word: "spontaneous",
        ipa: "/sp\u0252n\u02C8te\u026A.ni.\u0259s/",
        meaning: "t\u1EF1 ph\xE1t ng\u1EABu h\u1EE9ng",
        pos: "adj",
        level: "B2",
        synonym: "impulsive",
        antonym: "planned",
        blankSentence: "The crowd broke into ___ applause after the final chord."
      },
      {
        word: "thrive",
        ipa: "/\u03B8ra\u026Av/",
        meaning: "ph\xE1t tri\u1EC3n th\u1ECBnh v\u01B0\u1EE3ng",
        pos: "v",
        level: "B2",
        synonym: "flourish",
        antonym: "wither",
        blankSentence: "Tropical orchids ___ in warm, humid greenhouse air."
      },
      {
        word: "unanimous",
        ipa: "/ju\u02D0\u02C8n\xE6n.\u026A.m\u0259s/",
        meaning: "nh\u1EA5t tr\xED ho\xE0n to\xE0n",
        pos: "adj",
        level: "B2",
        synonym: "united",
        antonym: "divided",
        blankSentence: "The judges reached a ___ decision on the grand prize."
      },
      {
        word: "velocity",
        ipa: "/v\u0259\u02C8l\u0252s.\u0259.ti/",
        meaning: "v\u1EADn t\u1ED1c",
        pos: "n",
        level: "B2",
        synonym: "speed",
        blankSentence: "The arrow flew across the arena at remarkable ___."
      },
      {
        word: "widespread",
        ipa: "/\u02CCwa\u026Ad\u02C8spred/",
        meaning: "lan r\u1ED9ng ph\u1ED5 bi\u1EBFn",
        pos: "adj",
        level: "B2",
        synonym: "extensive",
        antonym: "localized",
        blankSentence: "Solar panels have gained ___ adoption in sunny towns."
      },
      {
        word: "yield",
        ipa: "/ji\u02D0ld/",
        meaning: "mang l\u1EA1i s\u1EA3n sinh",
        pos: "v",
        level: "B2",
        synonym: "produce",
        blankSentence: "Consistent daily reading will ___ lasting fluency."
      }
    ],
    C1: [
      {
        word: "meticulous",
        ipa: "/m\u0259\u02C8t\u026Ak.j\u0259.l\u0259s/",
        meaning: "t\u1EC9 m\u1EC9 c\u1EA9n tr\u1ECDng",
        pos: "adj",
        level: "C1",
        synonym: "thorough",
        antonym: "careless",
        blankSentence: "The sculptor was ___ about smoothing every tiny clay edge."
      },
      {
        word: "ubiquitous",
        ipa: "/ju\u02D0\u02C8b\u026Ak.w\u026A.t\u0259s/",
        meaning: "ph\u1ED5 bi\u1EBFn kh\u1EAFp n\u01A1i",
        pos: "adj",
        level: "C1",
        synonym: "omnipresent",
        antonym: "rare",
        blankSentence: "Smartphones have become ___ in modern everyday life."
      },
      {
        word: "eloquent",
        ipa: "/\u02C8el.\u0259.kw\u0259nt/",
        meaning: "h\xF9ng bi\u1EC7n l\u01B0u lo\xE1t",
        pos: "adj",
        level: "C1",
        synonym: "articulate",
        antonym: "inarticulate",
        blankSentence: "Her ___ closing speech moved the entire audience."
      },
      {
        word: "pragmatic",
        ipa: "/pr\xE6\u0261\u02C8m\xE6t.\u026Ak/",
        meaning: "th\u1EF1c t\u1EBF th\u1EF1c d\u1EE5ng",
        pos: "adj",
        level: "C1",
        synonym: "practical",
        antonym: "idealistic",
        blankSentence: "We took a ___ approach to ship the update on time."
      },
      {
        word: "mitigate",
        ipa: "/\u02C8m\u026At.\u026A.\u0261e\u026At/",
        meaning: "gi\u1EA3m thi\u1EC3u t\xE1c h\u1EA1i",
        pos: "v",
        level: "C1",
        synonym: "alleviate",
        antonym: "aggravate",
        blankSentence: "Early warning systems help ___ the impact of storms."
      },
      {
        word: "ephemeral",
        ipa: "/\u026A\u02C8fem.\u0259r.\u0259l/",
        meaning: "ph\xF9 du ng\u1EAFn ng\u1EE7i",
        pos: "adj",
        level: "C1",
        synonym: "fleeting",
        antonym: "eternal",
        blankSentence: "Cherry blossoms are loved for their ___ spring beauty."
      },
      {
        word: "scrutinize",
        ipa: "/\u02C8skru\u02D0.t\u026A.na\u026Az/",
        meaning: "xem x\xE9t k\u1EF9 l\u01B0\u1EE1ng",
        pos: "v",
        level: "C1",
        synonym: "inspect",
        antonym: "overlook",
        blankSentence: "Editors ___ every paragraph before the book goes to print."
      },
      {
        word: "catalyst",
        ipa: "/\u02C8k\xE6t.\u0259l.\u026Ast/",
        meaning: "ch\u1EA5t x\xFAc t\xE1c",
        pos: "n",
        level: "C1",
        synonym: "spark",
        blankSentence: "The science fair served as a ___ for her robotics career."
      },
      {
        word: "tenacious",
        ipa: "/t\u0259\u02C8ne\u026A.\u0283\u0259s/",
        meaning: "ngoan c\u01B0\u1EDDng b\u1EC1n b\u1EC9",
        pos: "adj",
        level: "C1",
        synonym: "persistent",
        antonym: "yielding",
        blankSentence: "Only a ___ challenger can outlast the hard-mode Bot."
      },
      {
        word: "ambiguous",
        ipa: "/\xE6m\u02C8b\u026A\u0261.ju.\u0259s/",
        meaning: "m\u01A1 h\u1ED3 \u0111a ngh\u0129a",
        pos: "adj",
        level: "C1",
        synonym: "vague",
        antonym: "explicit",
        blankSentence: "The contract wording was ___ and needed clarification."
      },
      {
        word: "corroborate",
        ipa: "/k\u0259\u02C8r\u0252b.\u0259.re\u026At/",
        meaning: "ch\u1EE9ng th\u1EF1c c\u1EE7ng c\u1ED1",
        pos: "v",
        level: "C1",
        synonym: "confirm",
        antonym: "contradict",
        blankSentence: "Two witnesses stepped forward to ___ the timeline."
      },
      {
        word: "altruistic",
        ipa: "/\u02CC\xE6l.tru\u02C8\u026As.t\u026Ak/",
        meaning: "v\u1ECB tha nh\xE2n h\u1EADu",
        pos: "adj",
        level: "C1",
        synonym: "selfless",
        antonym: "selfish",
        blankSentence: "Volunteering without reward is a truly ___ act."
      },
      {
        word: "discrepancy",
        ipa: "/d\u026A\u02C8skrep.\u0259n.si/",
        meaning: "s\u1EF1 ch\xEAnh l\u1EC7ch",
        pos: "n",
        level: "C1",
        synonym: "mismatch",
        antonym: "consistency",
        blankSentence: "The auditor quickly spotted a ___ in the final totals."
      },
      {
        word: "lucid",
        ipa: "/\u02C8lu\u02D0.s\u026Ad/",
        meaning: "s\xE1ng r\xF5 minh b\u1EA1ch",
        pos: "adj",
        level: "C1",
        synonym: "clear",
        antonym: "obscure",
        blankSentence: "He gave a remarkably ___ explanation of quantum theory."
      },
      {
        word: "obsolete",
        ipa: "/\u02CC\u0252b.s\u0259l\u02C8i\u02D0t/",
        meaning: "l\u1ED7i th\u1EDDi l\u1EA1c h\u1EADu",
        pos: "adj",
        level: "C1",
        synonym: "outdated",
        antonym: "cutting-edge",
        blankSentence: "Floppy disks became ___ once flash drives arrived."
      },
      {
        word: "intricate",
        ipa: "/\u02C8\u026An.tr\u026A.k\u0259t/",
        meaning: "tinh x\u1EA3o ph\u1EE9c t\u1EA1p",
        pos: "adj",
        level: "C1",
        synonym: "elaborate",
        antonym: "simple",
        blankSentence: "The castle gates featured ___ carvings of ancient dragons."
      },
      {
        word: "fortitude",
        ipa: "/\u02C8f\u0254\u02D0.t\u026A.t\u0283u\u02D0d/",
        meaning: "ngh\u1ECB l\u1EF1c v\u1EEFng v\xE0ng",
        pos: "n",
        level: "C1",
        synonym: "strength",
        antonym: "weakness",
        blankSentence: "She faced the long recovery with admirable ___."
      },
      {
        word: "exacerbate",
        ipa: "/\u026A\u0261\u02C8z\xE6s.\u0259.be\u026At/",
        meaning: "l\xE0m tr\u1EA7m tr\u1ECDng th\xEAm",
        pos: "v",
        level: "C1",
        synonym: "worsen",
        antonym: "improve",
        blankSentence: "Ignoring the warning signs will only ___ the crisis."
      },
      {
        word: "candid",
        ipa: "/\u02C8k\xE6n.d\u026Ad/",
        meaning: "th\u1EB3ng th\u1EAFn ch\xE2n th\xE0nh",
        pos: "adj",
        level: "C1",
        synonym: "frank",
        antonym: "deceptive",
        blankSentence: "Thank you for your ___ feedback on our first draft."
      },
      {
        word: "proliferate",
        ipa: "/pr\u0259\u02C8l\u026Af.\u0259.re\u026At/",
        meaning: "sinh s\xF4i lan r\u1ED9ng",
        pos: "v",
        level: "C1",
        synonym: "multiply",
        antonym: "dwindle",
        blankSentence: "Cozy indie cafes continue to ___ across the district."
      },
      {
        word: "immutable",
        ipa: "/\u026A\u02C8mju\u02D0.t\u0259.b\u0259l/",
        meaning: "b\u1EA5t bi\u1EBFn kh\xF4ng \u0111\u1ED5i",
        pos: "adj",
        level: "C1",
        synonym: "unchangeable",
        antonym: "mutable",
        blankSentence: "The fundamental laws of physics remain ___ everywhere."
      },
      {
        word: "astute",
        ipa: "/\u0259\u02C8stju\u02D0t/",
        meaning: "s\u1EAFc s\u1EA3o tinh t\u01B0\u1EDDng",
        pos: "adj",
        level: "C1",
        synonym: "shrewd",
        antonym: "naive",
        blankSentence: "An ___ player notices the Bot rhythm and strikes first."
      },
      {
        word: "concise",
        ipa: "/k\u0259n\u02C8sa\u026As/",
        meaning: "ng\u1EAFn g\u1ECDn s\xFAc t\xEDch",
        pos: "adj",
        level: "C1",
        synonym: "brief",
        antonym: "wordy",
        blankSentence: "Keep your summary ___ so readers grasp the main point."
      },
      {
        word: "paradox",
        ipa: "/\u02C8p\xE6r.\u0259.d\u0252ks/",
        meaning: "ngh\u1ECBch l\xFD",
        pos: "n",
        level: "C1",
        synonym: "contradiction",
        blankSentence: "It is a curious ___ that slowing down helps you finish faster."
      },
      {
        word: "zealous",
        ipa: "/\u02C8zel.\u0259s/",
        meaning: "nhi\u1EC7t huy\u1EBFt h\u0103ng say",
        pos: "adj",
        level: "C1",
        synonym: "passionate",
        antonym: "apathetic",
        blankSentence: "The ___ fans cheered loudly through the final round."
      },
      {
        word: "acumen",
        ipa: "/\u02C8\xE6k.j\u028A.m\u0259n/",
        meaning: "s\u1EF1 nh\u1EA1y b\xE9n s\u1EAFc s\u1EA3o",
        pos: "n",
        level: "C1",
        synonym: "shrewdness",
        blankSentence: "Her tactical ___ turned a losing battle into triumph."
      },
      {
        word: "benevolent",
        ipa: "/b\u0259\u02C8nev.\u0259l.\u0259nt/",
        meaning: "nh\xE2n t\u1EEB \u0111\u1ED9 l\u01B0\u1EE3ng",
        pos: "adj",
        level: "C1",
        synonym: "kindhearted",
        antonym: "malevolent",
        blankSentence: "The ___ monarch opened the royal library to every citizen."
      },
      {
        word: "bolster",
        ipa: "/\u02C8b\u0259\u028Al.st\u0259r/",
        meaning: "c\u1EE7ng c\u1ED1 t\u0103ng c\u01B0\u1EDDng",
        pos: "v",
        level: "C1",
        synonym: "reinforce",
        antonym: "undermine",
        blankSentence: "New evidence helped ___ the historian\u2019s bold claim."
      },
      {
        word: "cogent",
        ipa: "/\u02C8k\u0259\u028A.d\u0292\u0259nt/",
        meaning: "thuy\u1EBFt ph\u1EE5c ch\u1EB7t ch\u1EBD",
        pos: "adj",
        level: "C1",
        synonym: "compelling",
        antonym: "unconvincing",
        blankSentence: "She delivered a ___ defense that swayed the entire panel."
      },
      {
        word: "conundrum",
        ipa: "/k\u0259\u02C8n\u028Cn.dr\u0259m/",
        meaning: "c\xE2u \u0111\u1ED1 h\xF3c b\xFAa",
        pos: "n",
        level: "C1",
        synonym: "riddle",
        blankSentence: "Balancing speed and accuracy remains a classic ___."
      },
      {
        word: "deft",
        ipa: "/deft/",
        meaning: "kh\xE9o l\xE9o \u0111i\xEAu luy\u1EC7n",
        pos: "adj",
        level: "C1",
        synonym: "skillful",
        antonym: "clumsy",
        blankSentence: "With a ___ flick of the wrist, the rogue deflected the bolt."
      },
      {
        word: "diligent",
        ipa: "/\u02C8d\u026Al.\u026A.d\u0292\u0259nt/",
        meaning: "si\xEAng n\u0103ng c\u1EA7n m\u1EABn",
        pos: "adj",
        level: "C1",
        synonym: "industrious",
        antonym: "lazy",
        blankSentence: "Through ___ study, she mastered five hundred new terms."
      },
      {
        word: "disseminate",
        ipa: "/d\u026A\u02C8sem.\u026A.ne\u026At/",
        meaning: "ph\u1ED5 bi\u1EBFn lan truy\u1EC1n",
        pos: "v",
        level: "C1",
        synonym: "spread",
        antonym: "suppress",
        blankSentence: "Public radio helped ___ vital safety tips across the region."
      },
      {
        word: "enigmatic",
        ipa: "/\u02CCen.\u026A\u0261\u02C8m\xE6t.\u026Ak/",
        meaning: "b\xED \u1EA9n kh\xF3 hi\u1EC3u",
        pos: "adj",
        level: "C1",
        synonym: "mysterious",
        antonym: "transparent",
        blankSentence: "The shadow mage spoke in ___ riddles before casting."
      },
      {
        word: "fastidious",
        ipa: "/f\xE6\u02C8st\u026Ad.i.\u0259s/",
        meaning: "k\u1EF9 t\xEDnh c\u1EA7u to\xE0n",
        pos: "adj",
        level: "C1",
        synonym: "particular",
        antonym: "sloppy",
        blankSentence: "The chef was ___ about the freshness of every herb."
      },
      {
        word: "gregarious",
        ipa: "/\u0261r\u026A\u02C8\u0261e\u0259.ri.\u0259s/",
        meaning: "h\xF2a \u0111\u1ED3ng th\xEDch giao ti\u1EBFp",
        pos: "adj",
        level: "C1",
        synonym: "sociable",
        antonym: "reclusive",
        blankSentence: "His ___ personality made newcomers feel welcome right away."
      },
      {
        word: "harbinger",
        ipa: "/\u02C8h\u0251\u02D0.b\u026An.d\u0292\u0259r/",
        meaning: "\u0111i\u1EC1m b\xE1o tr\u01B0\u1EDBc",
        pos: "n",
        level: "C1",
        synonym: "forerunner",
        blankSentence: "Warm southern winds are a ___ of early spring."
      },
      {
        word: "impeccable",
        ipa: "/\u026Am\u02C8pek.\u0259.b\u0259l/",
        meaning: "ho\xE0n h\u1EA3o kh\xF4ng t\xEC v\u1EBFt",
        pos: "adj",
        level: "C1",
        synonym: "flawless",
        antonym: "flawed",
        blankSentence: "Her ___ timing landed a critical strike on the boss."
      },
      {
        word: "incessant",
        ipa: "/\u026An\u02C8ses.\u0259nt/",
        meaning: "kh\xF4ng ng\u1EEBng ngh\u1EC9",
        pos: "adj",
        level: "C1",
        synonym: "relentless",
        antonym: "intermittent",
        blankSentence: "The ___ rain drummed against the castle rooftops all night."
      },
      {
        word: "juxtapose",
        ipa: "/\u02CCd\u0292\u028Ck.st\u0259\u02C8p\u0259\u028Az/",
        meaning: "\u0111\u1EB7t c\u1EA1nh nhau \u0111\u1ED1i chi\u1EBFu",
        pos: "v",
        level: "C1",
        synonym: "contrast",
        blankSentence: "The exhibit chose to ___ ancient pottery with modern clay art."
      },
      {
        word: "magnanimous",
        ipa: "/m\xE6\u0261\u02C8n\xE6n.\u026A.m\u0259s/",
        meaning: "cao th\u01B0\u1EE3ng h\xE0o hi\u1EC7p",
        pos: "adj",
        level: "C1",
        synonym: "noble",
        antonym: "petty",
        blankSentence: "In a ___ gesture, the champion praised her rival\u2019s skill."
      },
      {
        word: "nuance",
        ipa: "/\u02C8nju\u02D0.\u0251\u02D0ns/",
        meaning: "s\u1EAFc th\xE1i tinh t\u1EBF",
        pos: "n",
        level: "C1",
        synonym: "subtlety",
        blankSentence: "Good translators capture every ___ of tone and humor."
      },
      {
        word: "ostensible",
        ipa: "/\u0252\u02C8sten.s\u0259.b\u0259l/",
        meaning: "b\u1EC1 ngo\xE0i c\xF3 v\u1EBB",
        pos: "adj",
        level: "C1",
        synonym: "apparent",
        antonym: "actual",
        blankSentence: "His ___ reason for visiting was business, though he loved the festival."
      },
      {
        word: "panacea",
        ipa: "/\u02CCp\xE6n.\u0259\u02C8si\u02D0.\u0259/",
        meaning: "li\u1EC1u thu\u1ED1c v\u1EA1n n\u0103ng",
        pos: "n",
        level: "C1",
        synonym: "cure-all",
        blankSentence: "Technology is helpful, yet it is no ___ for steady practice."
      },
      {
        word: "quintessential",
        ipa: "/\u02CCkw\u026An.t\u026A\u02C8sen.\u0283\u0259l/",
        meaning: "tinh t\xFAy \u0111i\u1EC3n h\xECnh nh\u1EA5t",
        pos: "adj",
        level: "C1",
        synonym: "archetypal",
        blankSentence: "That golden armor is the ___ look of a royal paladin."
      },
      {
        word: "reconcile",
        ipa: "/\u02C8rek.\u0259n.sa\u026Al/",
        meaning: "h\xF2a gi\u1EA3i dung h\xF2a",
        pos: "v",
        level: "C1",
        synonym: "harmonize",
        antonym: "alienate",
        blankSentence: "The two guilds met to ___ their long-standing differences."
      },
      {
        word: "sagacious",
        ipa: "/s\u0259\u02C8\u0261e\u026A.\u0283\u0259s/",
        meaning: "minh tri\u1EBFt s\xE1ng su\u1ED1t",
        pos: "adj",
        level: "C1",
        synonym: "wise",
        antonym: "foolish",
        blankSentence: "The ___ elder advised patience before crossing the bridge."
      },
      {
        word: "taciturn",
        ipa: "/\u02C8t\xE6s.\u026A.t\u025C\u02D0n/",
        meaning: "\xEDt n\xF3i tr\u1EA7m l\u1EB7ng",
        pos: "adj",
        level: "C1",
        synonym: "reserved",
        antonym: "talkative",
        blankSentence: "The ___ stone golem answered only with thunderous footsteps."
      },
      {
        word: "unequivocal",
        ipa: "/\u02CC\u028Cn.\u026A\u02C8kw\u026Av.\u0259.k\u0259l/",
        meaning: "d\u1EE9t kho\xE1t r\xF5 r\xE0ng",
        pos: "adj",
        level: "C1",
        synonym: "unmistakable",
        antonym: "ambiguous",
        blankSentence: "The referee gave an ___ signal to start the final match."
      },
      {
        word: "venerable",
        ipa: "/\u02C8ven.\u0259r.\u0259.b\u0259l/",
        meaning: "\u0111\xE1ng k\xEDnh l\xE2u \u0111\u1EDDi",
        pos: "adj",
        level: "C1",
        synonym: "respected",
        blankSentence: "Students gathered beneath the ___ oak tree in the courtyard."
      },
      {
        word: "whimsical",
        ipa: "/\u02C8w\u026Am.z\u026A.k\u0259l/",
        meaning: "ng\u1ED9 ngh\u0129nh k\u1EF3 \u1EA3o",
        pos: "adj",
        level: "C1",
        synonym: "playful",
        antonym: "solemn",
        blankSentence: "The arena is framed by ___ spiral trees and warm lanterns."
      }
    ]
  };
  var FINISHER_WORDS = {
    A1: [
      { word: "STAR", meaning: "ng\xF4i sao" },
      { word: "FIRE", meaning: "ng\u1ECDn l\u1EEDa" },
      { word: "HERO", meaning: "anh h\xF9ng" },
      { word: "WIND", meaning: "c\u01A1n gi\xF3" },
      { word: "GOLD", meaning: "v\xE0ng r\xF2ng" },
      { word: "KING", meaning: "nh\xE0 vua" },
      { word: "MOON", meaning: "m\u1EB7t tr\u0103ng" },
      { word: "WAVE", meaning: "ng\u1ECDn s\xF3ng" }
    ],
    A2: [
      { word: "BRAVE", meaning: "d\u0169ng c\u1EA3m" },
      { word: "STORM", meaning: "c\u01A1n b\xE3o" },
      { word: "LIGHT", meaning: "\xE1nh s\xE1ng" },
      { word: "POWER", meaning: "s\u1EE9c m\u1EA1nh" },
      { word: "MAGIC", meaning: "ph\xE9p thu\u1EADt" },
      { word: "FLAME", meaning: "ng\u1ECDn l\u1EEDa" },
      { word: "CROWN", meaning: "v\u01B0\u01A1ng mi\u1EC7n" },
      { word: "SWORD", meaning: "thanh ki\u1EBFm" }
    ],
    B1: [
      { word: "STRIKE", meaning: "tung \u0111\xF2n" },
      { word: "SHIELD", meaning: "l\xE1 ch\u1EAFn" },
      { word: "VICTOR", meaning: "ng\u01B0\u1EDDi th\u1EAFng" },
      { word: "SPIRIT", meaning: "tinh th\u1EA7n" },
      { word: "BLAZE", meaning: "b\xF9ng ch\xE1y" },
      { word: "LEGEND", meaning: "huy\u1EC1n tho\u1EA1i" },
      { word: "ENERGY", meaning: "n\u0103ng l\u01B0\u1EE3ng" },
      { word: "CHARGE", meaning: "xung phong" }
    ],
    B2: [
      { word: "TRIUMPH", meaning: "chi\u1EBFn th\u1EAFng" },
      { word: "VALOR", meaning: "l\xF2ng qu\u1EA3 c\u1EA3m" },
      { word: "RADIANT", meaning: "r\u1EA1ng r\u1EE1" },
      { word: "SURGE", meaning: "d\xE2ng tr\xE0o" },
      { word: "TEMPEST", meaning: "cu\u1ED3ng phong" },
      { word: "CHAMPION", meaning: "nh\xE0 v\xF4 \u0111\u1ECBch" },
      { word: "ECLIPSE", meaning: "nh\u1EADt th\u1EF1c" }
    ],
    C1: [
      { word: "ZENITH", meaning: "\u0111\u1EC9nh cao" },
      { word: "VALIANT", meaning: "anh d\u0169ng" },
      { word: "VORTEX", meaning: "xo\xE1y n\u0103ng l\u01B0\u1EE3ng" },
      { word: "APEX", meaning: "c\u1EF1c \u0111\u1EC9nh" },
      { word: "CATALYST", meaning: "ch\u1EA5t x\xFAc t\xE1c" },
      { word: "PINNACLE", meaning: "t\u1ED9t \u0111\u1EC9nh" },
      { word: "SOVEREIGN", meaning: "t\u1ED1i th\u01B0\u1EE3ng" }
    ]
  };

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/quizEngine.ts
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function pickDistractors(pool, target, count, keyFn) {
    const targetKey = keyFn(target).toLowerCase();
    const candidates = shuffle(
      pool.filter((v) => v.word !== target.word && keyFn(v).toLowerCase() !== targetKey)
    );
    const picked = [];
    const used = /* @__PURE__ */ new Set([targetKey]);
    for (const c of candidates) {
      const k = keyFn(c).toLowerCase();
      if (!used.has(k)) {
        used.add(k);
        picked.push(c);
        if (picked.length === count) break;
      }
    }
    return picked;
  }
  var QuizDeckManager = class {
    constructor() {
      __publicField(this, "bags", {});
      __publicField(this, "recentWords", {});
      __publicField(this, "seenWordsStorageKey", "vocab_arena_seen_v2");
      __publicField(this, "kindCursor", {});
      __publicField(this, "finisherBags", {});
      this.loadSeenFromStorage();
    }
    loadSeenFromStorage() {
      try {
        const raw = localStorage.getItem(this.seenWordsStorageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          this.recentWords = parsed;
        }
      } catch {
      }
    }
    saveSeenToStorage() {
      try {
        localStorage.setItem(this.seenWordsStorageKey, JSON.stringify(this.recentWords));
      } catch {
      }
    }
    refillBag(level) {
      const pool = VOCAB_BANK[level];
      const recentList = this.recentWords[level] || [];
      const recentSet = new Set(recentList);
      const unseen = shuffle(pool.filter((v) => !recentSet.has(v.word)));
      const seen = shuffle(pool.filter((v) => recentSet.has(v.word)));
      const fresh = [...unseen, ...seen];
      this.bags[level] = fresh;
      return fresh;
    }
    drawEntry(level) {
      const pool = VOCAB_BANK[level];
      let bag = this.bags[level];
      if (!bag || bag.length === 0) {
        bag = this.refillBag(level);
      }
      const entry = bag.shift();
      const recent = this.recentWords[level] || [];
      const maxRecent = Math.max(12, Math.floor(pool.length * 0.7));
      const existingIdx = recent.indexOf(entry.word);
      if (existingIdx !== -1) {
        recent.splice(existingIdx, 1);
      }
      recent.push(entry.word);
      while (recent.length > maxRecent) {
        recent.shift();
      }
      this.recentWords[level] = recent;
      this.saveSeenToStorage();
      return entry;
    }
    drawQuestion(level, qNumber) {
      const pool = VOCAB_BANK[level];
      const entry = this.drawEntry(level);
      const cursor = this.kindCursor[level] ?? 0;
      this.kindCursor[level] = cursor + 1;
      return buildQuestionFromEntry(pool, entry, level, qNumber, cursor);
    }
    drawBatch(level, count = 20, startIndex = 1) {
      const questions = [];
      for (let i = 0; i < count; i++) {
        questions.push(this.drawQuestion(level, startIndex + i));
      }
      return questions;
    }
    drawFinisherWord(level) {
      let bag = this.finisherBags[level];
      if (!bag || bag.length === 0) {
        bag = shuffle(FINISHER_WORDS[level] || FINISHER_WORDS.A1);
        this.finisherBags[level] = bag;
      }
      return bag.shift();
    }
    getRemainingInBag(level) {
      return this.bags[level]?.length ?? VOCAB_BANK[level].length;
    }
  };
  function buildQuestionFromEntry(pool, entry, level, qNumber, cursor) {
    const isAdvanced = level === "B1" || level === "B2" || level === "C1";
    const allowedKinds = ["en_vi", "vi_en", "ipa_en"];
    if (isAdvanced && entry.blankSentence) {
      allowedKinds.push("fill_blank");
    }
    if (isAdvanced && (entry.synonym || entry.antonym)) {
      allowedKinds.push("syn_ant");
    }
    const kind = allowedKinds[cursor % allowedKinds.length];
    if (kind === "en_vi") {
      const distractors2 = pickDistractors(pool, entry, 3, (v) => v.meaning);
      const rawOptions2 = shuffle([
        { label: entry.meaning, isCorrect: true },
        ...distractors2.map((d) => ({ label: d.meaning, isCorrect: false }))
      ]);
      return {
        index: qNumber,
        total: qNumber,
        kind: "en_vi",
        kindLabel: "Anh \u2192 Vi\u1EC7t",
        prompt: entry.word,
        subPrompt: `(${entry.pos}.)`,
        targetWord: entry.word,
        targetIpa: entry.ipa,
        targetMeaning: entry.meaning,
        options: rawOptions2,
        correctIndex: rawOptions2.findIndex((o) => o.isCorrect)
      };
    }
    if (kind === "vi_en") {
      const distractors2 = pickDistractors(pool, entry, 3, (v) => v.word);
      const rawOptions2 = shuffle([
        { label: entry.word, ipa: entry.ipa, isCorrect: true },
        ...distractors2.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false }))
      ]);
      return {
        index: qNumber,
        total: qNumber,
        kind: "vi_en",
        kindLabel: "Vi\u1EC7t \u2192 Anh",
        prompt: entry.meaning,
        subPrompt: `Ch\u1ECDn t\u1EEB ti\u1EBFng Anh (${entry.pos}.)`,
        targetWord: entry.word,
        targetIpa: entry.ipa,
        targetMeaning: entry.meaning,
        options: rawOptions2,
        correctIndex: rawOptions2.findIndex((o) => o.isCorrect)
      };
    }
    if (kind === "ipa_en") {
      const distractors2 = pickDistractors(pool, entry, 3, (v) => v.word);
      const rawOptions2 = shuffle([
        { label: entry.word, ipa: entry.ipa, isCorrect: true },
        ...distractors2.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false }))
      ]);
      return {
        index: qNumber,
        total: qNumber,
        kind: "ipa_en",
        kindLabel: "Ph\xE1t \xE2m / IPA \u2192 T\u1EEB",
        prompt: entry.ipa,
        subPrompt: "Nghe v\xE0 ch\u1ECDn t\u1EEB ti\u1EBFng Anh \u0111\xFAng",
        targetWord: entry.word,
        targetIpa: entry.ipa,
        targetMeaning: entry.meaning,
        options: rawOptions2,
        correctIndex: rawOptions2.findIndex((o) => o.isCorrect)
      };
    }
    if (kind === "fill_blank" && entry.blankSentence) {
      const distractors2 = pickDistractors(pool, entry, 3, (v) => v.word);
      const rawOptions2 = shuffle([
        { label: entry.word, ipa: entry.ipa, isCorrect: true },
        ...distractors2.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false }))
      ]);
      return {
        index: qNumber,
        total: qNumber,
        kind: "fill_blank",
        kindLabel: "\u0110i\u1EC1n t\u1EEB ng\u1EAFn",
        prompt: entry.blankSentence,
        subPrompt: `G\u1EE3i \xFD ngh\u0129a: ${entry.meaning}`,
        targetWord: entry.word,
        targetIpa: entry.ipa,
        targetMeaning: entry.meaning,
        options: rawOptions2,
        correctIndex: rawOptions2.findIndex((o) => o.isCorrect)
      };
    }
    const askAntonym = Boolean(entry.antonym && (!entry.synonym || Math.random() < 0.5));
    const relationLabel = askAntonym ? "Tr\xE1i ngh\u0129a (Antonym)" : "\u0110\u1ED3ng ngh\u0129a (Synonym)";
    const clueWord = askAntonym ? entry.antonym : entry.synonym;
    const distractors = pickDistractors(pool, entry, 3, (v) => v.word);
    const rawOptions = shuffle([
      { label: entry.word, ipa: entry.ipa, isCorrect: true },
      ...distractors.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false }))
    ]);
    return {
      index: qNumber,
      total: qNumber,
      kind: "syn_ant",
      kindLabel: askAntonym ? "Tr\xE1i ngh\u0129a" : "\u0110\u1ED3ng ngh\u0129a",
      prompt: `${relationLabel}: "${clueWord}"`,
      subPrompt: `Ch\u1ECDn t\u1EEB ${askAntonym ? "tr\xE1i ngh\u0129a" : "\u0111\u1ED3ng ngh\u0129a"} ph\xF9 h\u1EE3p`,
      targetWord: entry.word,
      targetIpa: entry.ipa,
      targetMeaning: entry.meaning,
      options: rawOptions,
      correctIndex: rawOptions.findIndex((o) => o.isCorrect)
    };
  }

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/scenes/BattleScene.ts
  var import_phaser = __toESM(require_phaser());

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/types.ts
  function getExpForNextLevel(heroLevel) {
    return 100 + (heroLevel - 1) * 60;
  }
  function getWeaponGlowTier(heroLevel) {
    if (heroLevel >= 4) return 2;
    if (heroLevel >= 2) return 1;
    return 0;
  }
  var HERO_CLASSES = [
    {
      id: "knight",
      name: "Knight",
      viName: "Hi\u1EC7p s\u0129",
      weapon: "Ki\u1EBFm d\xE0i",
      skillDesc: "Thi\xEAn Ki\u1EBFm \xC1nh S\xE1ng & L\xF4i K\xEDch",
      ultName: "THI\xCAN KI\u1EBEM GI\xC1NG TR\u1EA6N!",
      color: "#3b82f6",
      accentHex: 3718648,
      spriteKey: "hero_knight",
      spriteUrl: "assets/sprites/knight.png",
      attackSheetKey: "hero_knight_attack",
      attackSheetUrl: "assets/sprites/knight_attack_8x4.png",
      portraitUrl: "assets/sprites/knight.png",
      baseScaleComp: 1,
      sheetScaleComp: 1,
      sheetFrameCount: 26,
      attackStyle: "melee",
      sfxKind: "slash"
    },
    {
      id: "rogue",
      name: "Rogue",
      viName: "S\xE1t th\u1EE7",
      weapon: "Song \u0111ao & Phi ti\xEAu",
      skillDesc: "Ph\xE2n Th\xE2n Ch\u1EEF X & M\u01B0a Phi Ti\xEAu",
      ultName: "\u1EA2NH S\xC1T LI\xCAN HO\xC0N!",
      color: "#8b5cf6",
      accentHex: 12616956,
      spriteKey: "hero_rogue",
      spriteUrl: "assets/sprites/rogue.png",
      attackSheetKey: "hero_rogue_attack",
      attackSheetUrl: "assets/sprites/rogue_attack_8x4.png",
      portraitUrl: "assets/sprites/rogue.png",
      baseScaleComp: 1,
      sheetScaleComp: 1.035,
      sheetFrameCount: 29,
      attackStyle: "melee",
      sfxKind: "slash"
    },
    {
      id: "paladin",
      name: "Paladin",
      viName: "Th\xE1nh k\u1EF5 s\u0129",
      weapon: "Th\u01B0\u01A1ng d\xE0i & Khi\xEAn",
      skillDesc: "H\xE0o Quang & C\u1ED9t S\xE1ng Th\xE1nh",
      ultName: "TH\xC1NH QUANG XUY\xCAN PH\xC1!",
      color: "#f59e0b",
      accentHex: 16638023,
      spriteKey: "hero_paladin",
      spriteUrl: "assets/sprites/paladin.png",
      attackSheetKey: "hero_paladin_attack",
      attackSheetUrl: "assets/sprites/paladin_attack_8x4.png",
      portraitUrl: "assets/sprites/paladin.png",
      baseScaleComp: 1,
      sheetScaleComp: 1.195,
      sheetFrameCount: 28,
      attackStyle: "melee",
      sfxKind: "magic"
    },
    {
      id: "mage",
      name: "Mage",
      viName: "Ph\xE1p s\u01B0",
      weapon: "G\u1EADy ph\xE9p",
      skillDesc: "V\xF2ng Ma Thu\u1EADt, Thi\xEAn Th\u1EA1ch & S\xE9t",
      ultName: "THI\xCAN TH\u1EA0CH L\xD4I \u0110\xCCNH!",
      color: "#ec4899",
      accentHex: 11032055,
      spriteKey: "hero_mage",
      spriteUrl: "assets/sprites/mage.png",
      attackSheetKey: "hero_mage_attack",
      attackSheetUrl: "assets/sprites/mage_attack_8x4.png",
      portraitUrl: "assets/sprites/mage.png",
      baseScaleComp: 1,
      sheetScaleComp: 0.975,
      sheetFrameCount: 25,
      attackStyle: "ranged",
      sfxKind: "magic"
    }
  ];
  var ENEMY_ARCHETYPES = [
    {
      id: "goblin",
      name: "Goblin Raider",
      viName: "Y\xEAu Tinh R\xECu Chi\u1EBFn",
      weapon: "R\xECu chi\u1EBFn s\u1EE9t m\u1EBB",
      skillDesc: "B\u1ED5 R\xECu Cu\u1ED3ng N\u1ED9",
      ultName: "CU\u1ED2NG R\xCCU PH\xC1 \u0110\u1EA4T!",
      color: "#22c55e",
      accentHex: 16347926,
      spriteKey: "enemy_goblin",
      spriteUrl: "assets/sprites/enemy_goblin.png",
      attackSheetKey: "enemy_goblin_attack",
      attackSheetUrl: "assets/sprites/enemy_goblin_attack_8x4.png",
      portraitUrl: "assets/sprites/enemy_goblin.png",
      baseScaleComp: 0.85,
      sheetScaleComp: 1.021,
      sheetFrameCount: 24,
      attackStyle: "melee",
      sfxKind: "slash"
    },
    {
      id: "skeleton",
      name: "Bone Archer",
      viName: "X\u01B0\u01A1ng Cung Th\u1EE7",
      weapon: "Cung g\u1ED7 & T\xEAn x\u01B0\u01A1ng",
      skillDesc: "Lo\u1EA1t T\xEAn Xuy\xEAn Ph\xE1",
      ultName: "M\u01AFA T\xCAN U MINH!",
      color: "#ef4444",
      accentHex: 3462041,
      spriteKey: "enemy_skeleton",
      spriteUrl: "assets/sprites/enemy_skeleton.png",
      attackSheetKey: "enemy_skeleton_attack",
      attackSheetUrl: "assets/sprites/enemy_skeleton_attack_8x4.png",
      portraitUrl: "assets/sprites/enemy_skeleton.png",
      baseScaleComp: 0.86,
      sheetScaleComp: 1.091,
      sheetFrameCount: 25,
      attackStyle: "ranged",
      sfxKind: "slash"
    },
    {
      id: "darkmage",
      name: "Shadow Mage",
      viName: "Ph\xE1p S\u01B0 H\u1EAFc \xC1m",
      weapon: "Tr\u01B0\u1EE3ng H\u1EAFc Th\u1EA1ch",
      skillDesc: "C\u1EA7u H\u1EAFc \xC1m & S\xE9t T\xEDm",
      ultName: "L\xD4I \u0110\xCCNH B\xD3NG T\u1ED0I!",
      color: "#7c3aed",
      accentHex: 11032055,
      spriteKey: "enemy_darkmage",
      spriteUrl: "assets/sprites/enemy_darkmage.png",
      attackSheetKey: "enemy_darkmage_attack",
      attackSheetUrl: "assets/sprites/enemy_darkmage_attack_8x4.png",
      portraitUrl: "assets/sprites/enemy_darkmage.png",
      baseScaleComp: 0.86,
      sheetScaleComp: 0.962,
      sheetFrameCount: 24,
      attackStyle: "ranged",
      sfxKind: "magic"
    },
    {
      id: "golem",
      name: "Stone Golem",
      viName: "Kh\u1ED5ng L\u1ED3 \u0110\xE1 C\u1ED5",
      weapon: "N\u1EAFm \u0111\u1EA5m C\u1ED5 Ng\u1EEF",
      skillDesc: "\u0110\u1ECBa Ch\u1EA5n Nham Th\u1EA1ch",
      ultName: "\u0110\u1ECAA CH\u1EA4N C\u1ED4 NG\u1EEE!",
      color: "#d97706",
      accentHex: 16096779,
      spriteKey: "enemy_golem",
      spriteUrl: "assets/sprites/enemy_golem.png",
      attackSheetKey: "enemy_golem_attack",
      attackSheetUrl: "assets/sprites/enemy_golem_attack_8x4.png",
      portraitUrl: "assets/sprites/enemy_golem.png",
      baseScaleComp: 0.96,
      sheetScaleComp: 1.265,
      sheetFrameCount: 27,
      attackStyle: "melee",
      sfxKind: "slash"
    }
  ];
  var ALL_FIGHTERS = [...HERO_CLASSES, ...ENEMY_ARCHETYPES];
  function getFighterInfo(id) {
    return ALL_FIGHTERS.find((f) => f.id === id) || HERO_CLASSES[0];
  }
  var CEFR_LEVELS = [
    { id: "A1", label: "A1", desc: "C\u01A1 b\u1EA3n", badgeColor: "#22c55e" },
    { id: "A2", label: "A2", desc: "S\u01A1 c\u1EA5p", badgeColor: "#14b8a6" },
    { id: "B1", label: "B1", desc: "Trung c\u1EA5p", badgeColor: "#3b82f6" },
    { id: "B2", label: "B2", desc: "Tr\xEAn trung c\u1EA5p", badgeColor: "#a855f7" },
    { id: "C1", label: "C1", desc: "Cao c\u1EA5p", badgeColor: "#ef4444" }
  ];
  var DIFFICULTIES = [
    { id: "easy", label: "D\u1EC5", intervalMs: 6500, damage: 7, scoreMult: 1, desc: "Bot ra \u0111\xF2n ch\u1EADm" },
    { id: "medium", label: "Trung b\xECnh", intervalMs: 4800, damage: 10, scoreMult: 1.35, desc: "Nh\u1ECBp \u0111\u1EA5u c\xE2n b\u1EB1ng" },
    { id: "hard", label: "Kh\xF3", intervalMs: 3400, damage: 14, scoreMult: 1.8, desc: "Bot \xE1p l\u1EF1c c\u1EF1c nhanh" }
  ];

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/scenes/BattleScene.ts
  var BattleScene = class extends import_phaser.default.Scene {
    constructor() {
      super("BattleScene");
      __publicField(this, "bg");
      __publicField(this, "dimOverlay");
      __publicField(this, "flashOverlay");
      __publicField(this, "speedlinesOverlay");
      __publicField(this, "playerRig");
      __publicField(this, "botRig");
      __publicField(this, "mageOrbs", []);
      __publicField(this, "groundY", 392);
      __publicField(this, "arenaCenterX", 640);
      __publicField(this, "fighterScale", 0.56);
      __publicField(this, "ambientTimer", 0);
      __publicField(this, "auraParticleTimer", 0);
      __publicField(this, "isLobbyDemo", true);
      __publicField(this, "isBossStage", false);
      __publicField(this, "playerCombo", 0);
      __publicField(this, "weaponGlowTier", 0);
      __publicField(this, "hitStopRemainingMs", 0);
      __publicField(this, "onResizeBound");
    }
    preload() {
      this.load.image("arena_bg", "assets/backgrounds/arena_bg.png");
      for (const fighter of ALL_FIGHTERS) {
        this.load.image(fighter.spriteKey, fighter.spriteUrl);
        this.load.spritesheet(fighter.attackSheetKey, fighter.attackSheetUrl, {
          frameWidth: 512,
          frameHeight: 512
        });
      }
    }
    create() {
      this.isLobbyDemo = true;
      this.ambientTimer = 0;
      this.auraParticleTimer = 0;
      this.hitStopRemainingMs = 0;
      this.ensureTexturesAndAnims();
      this.bg = this.add.image(0, 0, "arena_bg").setOrigin(0.5, 0.695).setDepth(0);
      this.dimOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 593183, 0).setOrigin(0, 0).setDepth(6);
      this.flashOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 16777215, 0).setOrigin(0, 0).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(28);
      this.speedlinesOverlay = this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, "vfx_speedlines").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setDepth(24);
      this.mageOrbs = [16347926, 3718648, 12616956].map(
        (col) => this.add.image(0, 0, "vfx_glow").setTint(col).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(0.32).setAlpha(0).setDepth(11)
      );
      this.playerRig = this.createFighterRig("player", "knight");
      this.botRig = this.createFighterRig("bot", "goblin");
      this.layoutArena(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.layoutArena(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
          this.onResizeBound = void 0;
        }
      });
      this.events.emit("scene-ready");
    }
    ensureTexturesAndAnims() {
      if (!this.textures.exists("vfx_dot")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.fillCircle(12, 12, 12);
        g.generateTexture("vfx_dot", 24, 24);
        g.destroy();
      }
      if (!this.textures.exists("vfx_star")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        const cx = 16;
        const cy = 16;
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 15 : 6;
          const a = i * Math.PI / 5 - Math.PI / 2;
          pts.push(new import_phaser.default.Math.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
        }
        g.fillPoints(pts, true);
        g.generateTexture("vfx_star", 32, 32);
        g.destroy();
      }
      if (!this.textures.exists("vfx_shadow")) {
        const tex = this.textures.createCanvas("vfx_shadow", 256, 64);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 256, 64);
          ctx.save();
          ctx.translate(128, 32);
          ctx.scale(1, 0.25);
          const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 120);
          grad.addColorStop(0, "rgba(15, 23, 42, 0.65)");
          grad.addColorStop(0.55, "rgba(15, 23, 42, 0.38)");
          grad.addColorStop(1, "rgba(15, 23, 42, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, 120, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_glow")) {
        const tex = this.textures.createCanvas("vfx_glow", 128, 128);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 128, 128);
          const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
          grad.addColorStop(0.42, "rgba(255, 255, 255, 0.48)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 128, 128);
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_slash_crescent")) {
        const tex = this.textures.createCanvas("vfx_slash_crescent", 256, 256);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 256, 256);
          const drawCrescent = (outerR, innerR, shiftX, fillStyle, blur) => {
            ctx.save();
            ctx.filter = blur > 0 ? `blur(${blur}px)` : "none";
            ctx.fillStyle = fillStyle;
            ctx.beginPath();
            ctx.arc(118, 128, outerR, -Math.PI * 0.56, Math.PI * 0.56, false);
            ctx.arc(118 - shiftX, 128, innerR, Math.PI * 0.48, -Math.PI * 0.48, true);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          };
          drawCrescent(112, 92, 26, "rgba(255, 255, 255, 0.42)", 10);
          drawCrescent(108, 92, 24, "rgba(255, 255, 255, 0.88)", 3);
          drawCrescent(104, 96, 16, "rgba(255, 255, 255, 1.0)", 0);
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_beam_soft")) {
        const tex = this.textures.createCanvas("vfx_beam_soft", 128, 256);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 128, 256);
          const grad = ctx.createLinearGradient(0, 0, 128, 0);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(0.22, "rgba(255, 255, 255, 0.35)");
          grad.addColorStop(0.42, "rgba(255, 255, 255, 0.88)");
          grad.addColorStop(0.5, "rgba(255, 255, 255, 1.0)");
          grad.addColorStop(0.58, "rgba(255, 255, 255, 0.88)");
          grad.addColorStop(0.78, "rgba(255, 255, 255, 0.35)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 128, 256);
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_ring_soft")) {
        const tex = this.textures.createCanvas("vfx_ring_soft", 256, 256);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 256, 256);
          const grad = ctx.createRadialGradient(128, 128, 64, 128, 128, 126);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(0.58, "rgba(255, 255, 255, 0.14)");
          grad.addColorStop(0.78, "rgba(255, 255, 255, 0.95)");
          grad.addColorStop(0.86, "rgba(255, 255, 255, 1.0)");
          grad.addColorStop(0.94, "rgba(255, 255, 255, 0.38)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 256, 256);
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_spark_streak")) {
        const tex = this.textures.createCanvas("vfx_spark_streak", 128, 24);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 128, 24);
          const grad = ctx.createLinearGradient(0, 12, 128, 12);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(0.55, "rgba(255, 255, 255, 0.85)");
          grad.addColorStop(0.88, "rgba(255, 255, 255, 1.0)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(4, 12);
          ctx.quadraticCurveTo(86, 2, 124, 12);
          ctx.quadraticCurveTo(86, 22, 4, 12);
          ctx.closePath();
          ctx.fill();
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_magic_rune")) {
        const tex = this.textures.createCanvas("vfx_magic_rune", 256, 256);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 256, 256);
          ctx.translate(128, 128);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 114, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 96, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 2.5;
          for (let t = 0; t < 2; t++) {
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
              const a = i * Math.PI * 2 / 3 + t * Math.PI / 3 - Math.PI / 2;
              const px = Math.cos(a) * 95;
              const py = Math.sin(a) * 95;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          }
          for (let i = 0; i < 24; i++) {
            const a = i * Math.PI * 2 / 24;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 98, Math.sin(a) * 98);
            ctx.lineTo(Math.cos(a) * 112, Math.sin(a) * 112);
            ctx.stroke();
          }
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_speedlines")) {
        const tex = this.textures.createCanvas("vfx_speedlines", 512, 512);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 512, 512);
          ctx.translate(256, 256);
          for (let i = 0; i < 54; i++) {
            const a = i * Math.PI * 2 / 54 + i % 3 * 0.018;
            const innerR = 135 + i % 5 * 16;
            const outerR = 260;
            const spread = 0.012 + i % 3 * 5e-3;
            ctx.fillStyle = i % 3 === 0 ? "rgba(254, 240, 138, 0.78)" : "rgba(255, 255, 255, 0.68)";
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
            ctx.lineTo(Math.cos(a - spread) * outerR, Math.sin(a - spread) * outerR);
            ctx.lineTo(Math.cos(a + spread) * outerR, Math.sin(a + spread) * outerR);
            ctx.closePath();
            ctx.fill();
          }
          tex.refresh();
        }
      }
      if (!this.textures.exists("vfx_petal")) {
        const tex = this.textures.createCanvas("vfx_petal", 32, 32);
        if (tex) {
          const ctx = tex.getContext();
          ctx.clearRect(0, 0, 32, 32);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(16, 2);
          ctx.bezierCurveTo(28, 10, 26, 24, 16, 30);
          ctx.bezierCurveTo(6, 24, 4, 10, 16, 2);
          ctx.closePath();
          ctx.fill();
          tex.refresh();
        }
      }
      for (const fighter of ALL_FIGHTERS) {
        const animKey = `${fighter.id}_attack_anim`;
        if (!this.anims.exists(animKey)) {
          const total = fighter.sheetFrameCount;
          const frames = [];
          for (let f = 0; f < total; f += 2) {
            frames.push({ key: fighter.attackSheetKey, frame: f });
          }
          this.anims.create({
            key: animKey,
            frames,
            frameRate: 26,
            repeat: 0
          });
        }
      }
    }
    createFighterRig(side, fighterId) {
      const info = getFighterInfo(fighterId);
      const shadow = this.add.image(0, 0, "vfx_shadow").setOrigin(0.5, 0.5).setDepth(4);
      const chargeRing = this.add.graphics().setDepth(5);
      const auraRing = this.add.graphics().setDepth(7).setBlendMode(import_phaser.default.BlendModes.ADD);
      const auraGlow = this.add.image(0, 0, "vfx_glow").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setDepth(8);
      const sprite = this.add.sprite(0, 0, info.spriteKey).setOrigin(0.5, 1).setDepth(side === "player" ? 10 : 9);
      if (side === "bot") {
        sprite.setFlipX(true);
      }
      return {
        side,
        fighterId,
        sprite,
        shadow,
        auraGlow,
        auraRing,
        chargeRing,
        homeX: 0,
        homeY: 0,
        baseScale: 0.56,
        scaleMult: 1,
        busy: false,
        inStrikePhase: false,
        engaged: false,
        ko: false,
        idlePhase: side === "player" ? 0 : Math.PI * 0.7,
        comboStep: 0,
        returnTimer: null,
        attackQueue: []
      };
    }
    syncShadow(rig) {
      const lift = Math.max(0, rig.homeY - rig.sprite.y);
      const shrink = import_phaser.default.Math.Clamp(1 - lift / 210, 0.4, 1);
      const baseW = 0.92 * rig.baseScale;
      const baseH = 0.76 * rig.baseScale;
      rig.shadow.setPosition(rig.sprite.x, rig.homeY - 2);
      rig.shadow.setScale(baseW * shrink, baseH * shrink);
      rig.shadow.setAlpha((rig.ko ? 0.45 : 0.92) * shrink);
    }
    layoutArena(width, height) {
      if (!this.bg || !this.playerRig || !this.botRig) return;
      const w = Math.max(320, width);
      const h = Math.max(320, height);
      if (this.dimOverlay) {
        this.dimOverlay.setSize(w, h);
      }
      if (this.flashOverlay) {
        this.flashOverlay.setSize(w, h);
      }
      if (this.speedlinesOverlay) {
        this.speedlinesOverlay.setPosition(w * 0.5, h * 0.5).setDisplaySize(w * 1.06, h * 1.06);
      }
      const isShortLandscape = h < 500;
      const isPortrait = h > w * 1.1;
      const stageGroundRatio = isShortLandscape ? 0.43 : isPortrait ? 0.46 : 0.515;
      this.groundY = Math.round(h * stageGroundRatio);
      this.arenaCenterX = Math.round(w * 0.5);
      const anchorY = 0.685;
      const bgScale = Math.max(
        w / 2048,
        h / 1024,
        this.groundY / (1024 * anchorY),
        (h - this.groundY) / (1024 * (1 - anchorY))
      );
      this.bg.setOrigin(0.5, anchorY).setPosition(w * 0.5, this.groundY).setScale(bgScale);
      const spread = Math.min(w * 0.115, isPortrait ? w * 0.16 : 122);
      this.fighterScale = import_phaser.default.Math.Clamp(
        Math.min(w / 1380, h / 800) * (isShortLandscape ? 0.64 : 0.78),
        0.36,
        0.74
      );
      const pInfo = getFighterInfo(this.playerRig.fighterId);
      const bInfo = getFighterInfo(this.botRig.fighterId);
      this.playerRig.homeX = Math.round(this.arenaCenterX - spread);
      this.playerRig.homeY = this.groundY;
      this.playerRig.baseScale = this.fighterScale * this.playerRig.scaleMult * pInfo.baseScaleComp;
      this.botRig.homeX = Math.round(this.arenaCenterX + spread);
      this.botRig.homeY = this.groundY;
      this.botRig.baseScale = this.fighterScale * this.botRig.scaleMult * bInfo.baseScaleComp;
      for (const rig of [this.playerRig, this.botRig]) {
        if (!rig.busy && !rig.ko) {
          rig.sprite.setPosition(rig.homeX, rig.homeY);
          rig.sprite.setScale(rig.baseScale);
        }
        this.syncShadow(rig);
      }
    }
    setLobbyDemo(active) {
      this.isLobbyDemo = active;
    }
    setFighters(playerClass, botClass, isBoss = false, weaponGlowTier = 0) {
      this.isBossStage = isBoss;
      this.weaponGlowTier = weaponGlowTier;
      this.playerRig.scaleMult = 1;
      this.botRig.scaleMult = isBoss ? botClass === "golem" ? 1.18 : 1.24 : 1;
      this.applyFighterClass(this.playerRig, playerClass);
      this.applyFighterClass(this.botRig, botClass);
      this.layoutArena(this.scale.width, this.scale.height);
      this.resetFighters();
    }
    setPlayerCombo(combo) {
      this.playerCombo = combo;
    }
    setWeaponGlowTier(tier) {
      this.weaponGlowTier = tier;
    }
    getComboVfxMult() {
      if (this.playerCombo >= 15) return 1.65;
      if (this.playerCombo >= 10) return 1.42;
      if (this.playerCombo >= 5) return 1.22;
      return 1;
    }
    applyFighterClass(rig, fighterId) {
      rig.fighterId = fighterId;
      const info = getFighterInfo(fighterId);
      rig.sprite.anims.stop();
      rig.sprite.setTexture(info.spriteKey);
      rig.sprite.setFlipX(rig.side === "bot");
    }
    resetFighters() {
      this.hitStopRemainingMs = 0;
      this.tweens.timeScale = 1;
      this.tweens.killAll();
      this.cameras.main.setZoom(1);
      if (this.dimOverlay) this.dimOverlay.setAlpha(0);
      if (this.flashOverlay) this.flashOverlay.setAlpha(0);
      if (this.speedlinesOverlay) this.speedlinesOverlay.setAlpha(0);
      for (const rig of [this.playerRig, this.botRig]) {
        const info = getFighterInfo(rig.fighterId);
        if (rig.returnTimer) {
          rig.returnTimer.remove(false);
          rig.returnTimer = null;
        }
        rig.attackQueue = [];
        rig.busy = false;
        rig.inStrikePhase = false;
        rig.engaged = false;
        rig.ko = false;
        rig.comboStep = 0;
        rig.sprite.anims.stop();
        rig.sprite.setTexture(info.spriteKey);
        rig.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        rig.sprite.setAlpha(1);
        rig.sprite.setAngle(0);
        rig.sprite.setFlipX(rig.side === "bot");
        rig.sprite.setPosition(rig.homeX, rig.homeY);
        rig.sprite.setScale(rig.baseScale);
        rig.chargeRing.clear();
        rig.auraRing.clear();
        this.syncShadow(rig);
      }
    }
    setBotCharge(ratio) {
      if (!this.botRig || this.botRig.ko) return;
      const g = this.botRig.chargeRing;
      g.clear();
      if (this.isBossStage && !this.isLobbyDemo) {
        const pulse = 0.55 + 0.35 * Math.sin(this.ambientTimer * 5);
        const bx = 104 * this.botRig.baseScale;
        const by = 28 * this.botRig.baseScale;
        g.lineStyle(5, 16347926, 0.5 * pulse);
        g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, bx * 2, by * 2);
        g.lineStyle(2.5, 16638023, 0.72 * pulse);
        g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, bx * 1.6, by * 1.5);
      }
      if (ratio <= 0.15) return;
      const r = Math.min(1, ratio);
      const radiusX = 82 * this.botRig.baseScale;
      const radiusY = 23 * this.botRig.baseScale;
      const color = r > 0.8 ? 15680580 : r > 0.55 ? 16347926 : 16436245;
      g.lineStyle(4, color, 0.38 + r * 0.58);
      g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, radiusX * 2, radiusY * 2);
    }
    triggerHitStop(ms) {
      if (ms <= 0) return;
      this.hitStopRemainingMs = Math.max(this.hitStopRemainingMs, ms);
      this.tweens.timeScale = 0.03;
      if (this.playerRig?.sprite.anims.isPlaying) this.playerRig.sprite.anims.pause();
      if (this.botRig?.sprite.anims.isPlaying) this.botRig.sprite.anims.pause();
    }
    update(_time, delta) {
      const dtMs = Math.min(delta, 50);
      if (this.hitStopRemainingMs > 0) {
        this.hitStopRemainingMs -= dtMs;
        if (this.hitStopRemainingMs <= 0) {
          this.hitStopRemainingMs = 0;
          this.tweens.timeScale = 1;
          if (this.playerRig?.sprite.anims.isPaused) this.playerRig.sprite.anims.resume();
          if (this.botRig?.sprite.anims.isPaused) this.botRig.sprite.anims.resume();
        }
        return;
      }
      const dt = dtMs / 1e3;
      this.ambientTimer += dt;
      this.auraParticleTimer += dt;
      for (const rig of [this.playerRig, this.botRig]) {
        if (!rig) continue;
        if (!rig.busy && !rig.ko) {
          rig.idlePhase += dt * 4.2;
          const breath = Math.sin(rig.idlePhase);
          rig.sprite.setScale(
            rig.baseScale * (1 - breath * 0.025),
            rig.baseScale * (1 + breath * 0.028)
          );
          rig.sprite.y = rig.homeY;
        }
        this.syncShadow(rig);
      }
      this.updateFighterAuras();
      if (this.isLobbyDemo && this.ambientTimer > 3.2) {
        this.ambientTimer = 0;
        const attacker = Math.random() < 0.5 ? "player" : "bot";
        this.playDemoHop(attacker);
      }
    }
    updateFighterAuras() {
      if (this.playerRig && !this.playerRig.ko) {
        const pInfo = getFighterInfo(this.playerRig.fighterId);
        const comboTier = this.playerCombo >= 15 ? 4 : this.playerCombo >= 10 ? 3 : this.playerCombo >= 5 ? 2 : this.playerCombo >= 3 ? 1 : 0;
        const totalAura = Math.max(comboTier, this.weaponGlowTier);
        this.playerRig.auraRing.clear();
        if (totalAura > 0 && !this.isLobbyDemo) {
          const pulse = 0.86 + 0.16 * Math.sin(this.ambientTimer * (6 + comboTier * 2));
          const auraColor = comboTier >= 4 ? 16707722 : comboTier >= 3 ? 16007006 : comboTier >= 2 ? 16347926 : pInfo.accentHex;
          const px = this.playerRig.sprite.x;
          const py = this.playerRig.sprite.y - 125 * this.playerRig.baseScale;
          const glowScale = (1.35 + comboTier * 0.52) * this.playerRig.baseScale * pulse;
          this.playerRig.auraGlow.setPosition(px, py).setTint(auraColor).setScale(glowScale).setAlpha(Math.min(0.85, (0.38 + comboTier * 0.13) * pulse));
          if (comboTier >= 2) {
            const rx = (88 + comboTier * 18) * this.playerRig.baseScale * pulse;
            const ry = (24 + comboTier * 5) * this.playerRig.baseScale * pulse;
            this.playerRig.auraRing.lineStyle(4 + comboTier, auraColor, 0.72 * pulse);
            this.playerRig.auraRing.strokeEllipse(px, this.playerRig.homeY - 2, rx * 2, ry * 2);
            this.playerRig.auraRing.lineStyle(2.5, 16777215, 0.85 * pulse);
            this.playerRig.auraRing.strokeEllipse(px, this.playerRig.homeY - 2, rx * 1.45, ry * 1.45);
          }
        } else {
          this.playerRig.auraGlow.setAlpha(0);
        }
      }
      if (this.botRig && !this.botRig.ko && this.isBossStage && !this.isLobbyDemo) {
        const pulse = 0.82 + 0.18 * Math.sin(this.ambientTimer * 5.2);
        this.botRig.auraGlow.setPosition(this.botRig.sprite.x, this.botRig.sprite.y - 135 * this.botRig.baseScale).setTint(16347926).setScale(2.5 * this.botRig.baseScale * pulse).setAlpha(0.55 * pulse);
      } else if (this.botRig) {
        this.botRig.auraGlow.setAlpha(0);
      }
      const orbHost = this.playerRig && !this.playerRig.ko && (this.playerRig.fighterId === "mage" || this.playerRig.fighterId === "darkmage") ? this.playerRig : this.botRig && !this.botRig.ko && (this.botRig.fighterId === "mage" || this.botRig.fighterId === "darkmage") ? this.botRig : null;
      if (orbHost && this.mageOrbs.length === 3) {
        const cx = orbHost.sprite.x;
        const cy = orbHost.sprite.y - 140 * orbHost.baseScale;
        const rx = 86 * orbHost.baseScale;
        const ry = 26 * orbHost.baseScale;
        for (let i = 0; i < 3; i++) {
          const a = this.ambientTimer * 3.1 + i * Math.PI * 2 / 3;
          const ox = cx + Math.cos(a) * rx;
          const oy = cy + Math.sin(a) * ry + Math.sin(this.ambientTimer * 4.5 + i) * 8;
          const depth = Math.sin(a) > 0 ? 12 : 8;
          const sc = (0.34 + (Math.sin(a) + 1) * 0.11) * Math.max(0.7, orbHost.baseScale + 0.25);
          this.mageOrbs[i].setPosition(ox, oy).setScale(sc).setAlpha(0.92).setDepth(depth);
        }
      } else {
        for (const orb of this.mageOrbs) orb.setAlpha(0);
      }
      const moteInterval = this.playerCombo >= 15 ? 0.07 : this.playerCombo >= 10 ? 0.1 : this.playerCombo >= 5 ? 0.14 : 0.22;
      if (this.auraParticleTimer >= moteInterval) {
        this.auraParticleTimer = 0;
        if (this.playerRig && !this.playerRig.ko && !this.isLobbyDemo) {
          const pInfo = getFighterInfo(this.playerRig.fighterId);
          const comboTier = this.playerCombo >= 15 ? 4 : this.playerCombo >= 10 ? 3 : this.playerCombo >= 5 ? 2 : this.playerCombo >= 3 ? 1 : 0;
          const totalAura = Math.max(comboTier, this.weaponGlowTier);
          if (totalAura > 0) {
            const moteCount = comboTier >= 4 ? 3 : comboTier >= 2 ? 2 : 1;
            for (let i = 0; i < moteCount; i++) {
              const color = comboTier >= 4 ? i % 2 === 0 ? 16777215 : 16638023 : comboTier >= 3 ? i % 2 === 0 ? 16007006 : 16436245 : comboTier >= 2 ? i % 2 === 0 ? 16347926 : 16707722 : pInfo.accentHex;
              this.spawnAuraMote(
                this.playerRig.sprite.x + import_phaser.default.Math.Between(-58, 58) * this.playerRig.baseScale,
                this.playerRig.sprite.y - import_phaser.default.Math.Between(12, 195) * this.playerRig.baseScale,
                color,
                comboTier >= 2
              );
            }
          }
        }
        if (this.botRig && !this.botRig.ko && this.isBossStage && !this.isLobbyDemo) {
          this.spawnAuraMote(
            this.botRig.sprite.x + import_phaser.default.Math.Between(-60, 60) * this.botRig.baseScale,
            this.botRig.sprite.y - import_phaser.default.Math.Between(20, 210) * this.botRig.baseScale,
            Math.random() < 0.5 ? 16347926 : 15680580,
            true
          );
        }
      }
    }
    spawnAuraMote(x, y, color, isStar) {
      const mote = this.add.image(x, y, isStar ? "vfx_star" : "vfx_dot").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(import_phaser.default.Math.FloatBetween(0.32, 0.68)).setAlpha(0.92).setDepth(11);
      this.tweens.add({
        targets: mote,
        y: y - import_phaser.default.Math.Between(52, 108),
        x: x + import_phaser.default.Math.Between(-22, 22),
        alpha: 0,
        scale: 0.06,
        duration: import_phaser.default.Math.Between(360, 580),
        ease: "Quad.easeOut",
        onComplete: () => mote.destroy()
      });
    }
    playDemoHop(side) {
      const rig = side === "player" ? this.playerRig : this.botRig;
      if (!rig || rig.busy || rig.ko) return;
      rig.busy = true;
      this.tweens.add({
        targets: rig.sprite,
        y: rig.homeY - 32,
        duration: 190,
        yoyo: true,
        ease: "Quad.easeOut",
        onUpdate: () => this.syncShadow(rig),
        onComplete: () => {
          rig.busy = false;
          rig.sprite.y = rig.homeY;
          this.syncShadow(rig);
        }
      });
    }
    /**
     * Action Queue + Animation Cancel entry point.
     * Rapid consecutive answers chain directly into varied combo moves without retreating!
     */
    playAttack(params) {
      const attacker = params.attackerSide === "player" ? this.playerRig : this.botRig;
      const defender = params.attackerSide === "player" ? this.botRig : this.playerRig;
      if (!attacker || !defender || attacker.ko) return;
      if (attacker.returnTimer) {
        attacker.returnTimer.remove(false);
        attacker.returnTimer = null;
      }
      if (attacker.inStrikePhase) {
        if (attacker.attackQueue.length < 2) {
          attacker.attackQueue.push(params);
        } else {
          attacker.attackQueue[attacker.attackQueue.length - 1] = params;
        }
        return;
      }
      this.executeAttackNow(params);
    }
    executeAttackNow(params) {
      const attacker = params.attackerSide === "player" ? this.playerRig : this.botRig;
      const defender = params.attackerSide === "player" ? this.botRig : this.playerRig;
      if (!attacker || !defender || attacker.ko) return;
      if (params.isClash && !defender.ko && !params.isParried) {
        this.executeClashInteraction(attacker, defender, params);
        return;
      }
      const dir = attacker.side === "player" ? 1 : -1;
      const cls = attacker.fighterId;
      const tier = params.skillTier;
      const info = getFighterInfo(cls);
      const isMelee = info.attackStyle === "melee";
      const vfxMult = attacker.side === "player" ? this.getComboVfxMult() : 1;
      this.tweens.killTweensOf(attacker.sprite);
      attacker.busy = true;
      attacker.inStrikePhase = true;
      attacker.engaged = true;
      attacker.sprite.setDepth(14);
      defender.sprite.setDepth(9);
      const patterns = [
        "horizontal_slash",
        "jump_cleave",
        "dash_through",
        "rising_flurry",
        "spinning_burst"
      ];
      const pattern = patterns[attacker.comboStep % patterns.length];
      attacker.comboStep += 1;
      if (tier === 3 && !params.isParried) {
        this.flashUltimateDim();
        this.flashSpeedlines(0.85, 420);
        this.cameras.main.zoomTo(1.11, 110, "Cubic.easeOut");
        this.time.delayedCall(460, () => {
          if (!attacker.ko && !defender.ko) {
            this.cameras.main.zoomTo(1, 240, "Quad.easeInOut");
          }
        });
      } else if (params.isCrit && !params.isParried) {
        this.flashSpeedlines(0.42, 220);
        this.cameras.main.zoomTo(1.045, 70, "Cubic.easeOut");
        this.time.delayedCall(150, () => {
          if (!attacker.ko && !defender.ko) {
            this.cameras.main.zoomTo(1, 160, "Quad.easeInOut");
          }
        });
      }
      const animScale = attacker.baseScale * info.sheetScaleComp;
      const startPosX = attacker.sprite.x;
      const facingLeft = dir < 0;
      attacker.sprite.setFlipX(facingLeft);
      if (!defender.ko) {
        defender.sprite.setFlipX(defender.side === "bot");
      }
      const moveDir = dir;
      audio.playSfx("whoosh");
      this.spawnGroundDust(startPosX, attacker.homeY, -moveDir, tier === 3 ? 10 : 5);
      if (tier >= 2) {
        this.spawnChargeFlash(
          startPosX + moveDir * 24 * attacker.baseScale,
          attacker.homeY - 125 * attacker.baseScale,
          tier === 3 ? 16638023 : info.accentHex,
          (tier === 3 ? 2.4 : 1.55) * vfxMult
        );
      }
      if (cls === "mage" || cls === "darkmage") {
        this.spawnMagicCircle(
          startPosX,
          attacker.homeY - 2,
          tier,
          cls === "darkmage" ? 8141549 : void 0
        );
      }
      if (cls === "paladin" && tier >= 2) {
        this.spawnPaladinAura(startPosX, attacker.homeY - 120 * attacker.baseScale, tier === 3);
      }
      let targetX;
      let hopHeight;
      let dashDuration;
      if (!isMelee) {
        const rangedBase = attacker.homeX + dir * (pattern === "dash_through" ? 46 : 24);
        targetX = rangedBase;
        hopHeight = pattern === "jump_cleave" ? 54 : 18;
        dashDuration = 105;
      } else if (pattern === "dash_through") {
        const behindOffset = Math.round(78 * this.fighterScale);
        targetX = import_phaser.default.Math.Clamp(defender.homeX + moveDir * behindOffset, 80, this.scale.width - 80);
        hopHeight = 14;
        dashDuration = 100;
      } else if (pattern === "jump_cleave") {
        const closeOffset = Math.round(64 * this.fighterScale);
        targetX = defender.homeX - moveDir * closeOffset;
        hopHeight = Math.round(130 * Math.max(0.75, this.fighterScale + 0.35));
        dashDuration = 155;
      } else if (pattern === "spinning_burst") {
        const closeOffset = Math.round(58 * this.fighterScale);
        targetX = defender.homeX - moveDir * closeOffset;
        hopHeight = Math.round(74 * Math.max(0.75, this.fighterScale + 0.3));
        dashDuration = 125;
      } else {
        const closeOffset = Math.round(60 * this.fighterScale);
        targetX = defender.homeX - moveDir * closeOffset;
        hopHeight = pattern === "rising_flurry" ? 42 : 20;
        dashDuration = 105;
      }
      attacker.sprite.setScale(animScale);
      attacker.sprite.setAngle(moveDir * (pattern === "jump_cleave" ? 16 : 10));
      attacker.sprite.play(`${cls}_attack_anim`, true);
      if (isMelee) {
        this.spawnSpeedTrail(
          attacker,
          startPosX,
          targetX,
          tier === 3 ? 16638023 : info.accentHex,
          pattern === "dash_through" ? 6 : tier === 3 ? 5 : 3
        );
      }
      if (cls === "rogue" && tier >= 2) {
        this.spawnRogueClones(attacker, defender.homeX, tier === 3 ? 5 : 3);
      }
      this.tweens.add({
        targets: attacker.sprite,
        y: attacker.homeY - hopHeight,
        duration: Math.round(dashDuration * 0.52),
        yoyo: true,
        ease: pattern === "jump_cleave" ? "Sine.easeOut" : "Quad.easeOut",
        onUpdate: () => this.syncShadow(attacker)
      });
      this.tweens.add({
        targets: attacker.sprite,
        x: targetX,
        duration: dashDuration,
        ease: "Cubic.easeOut",
        onUpdate: () => this.syncShadow(attacker),
        onComplete: () => {
          if (attacker.ko) return;
          const strikeDir = pattern === "dash_through" && isMelee ? -moveDir : moveDir;
          attacker.sprite.setFlipX(strikeDir < 0);
          attacker.sprite.y = attacker.homeY;
          attacker.sprite.setAngle(strikeDir * (pattern === "jump_cleave" ? 18 : 11));
          this.spawnGroundDust(targetX, attacker.homeY, strikeDir, pattern === "jump_cleave" ? 12 : 6);
          if (!params.isParried) {
            this.spawnPatternBonusVfx(pattern, defender, strikeDir, tier === 3 ? 16638023 : info.accentHex, vfxMult);
            this.spawnClassSkillVfx(cls, attacker, defender, tier, strikeDir, vfxMult);
            if (params.isCrit) {
              this.spawnShockwaveRing(
                defender.homeX,
                defender.homeY - 125 * defender.baseScale,
                16777215,
                5.4 * vfxMult,
                11
              );
              this.spawnShockwaveRing(
                defender.homeX,
                defender.homeY - 125 * defender.baseScale,
                16638023,
                4.2 * vfxMult,
                8
              );
            }
            if (tier >= 2 || params.isCrit) {
              this.spawnHitstopFlash(defender.homeX, defender.homeY - 125 * defender.baseScale, tier === 3);
              this.triggerHitStop(tier === 3 ? 65 : 50);
            }
          }
          if (params.isParried) {
            this.playParryEffect(defender, strikeDir);
          } else {
            this.playHitReaction(defender, params.damage, tier, params.isCrit, vfxMult);
          }
          if (params.callout) {
            const calloutY = Math.max(58, attacker.homeY - 355 * this.fighterScale);
            this.spawnFloatingCallout(
              params.isParried ? defender.homeX : this.arenaCenterX - strikeDir * 24,
              calloutY,
              params.callout,
              tier === 3 ? "#fde047" : params.isCrit ? "#fde047" : params.isParried ? "#38bdf8" : "#fb923c",
              tier === 3 ? 42 : 34
            );
          }
          const chainReadyDelay = tier === 3 ? 160 : 95;
          this.time.delayedCall(chainReadyDelay, () => {
            attacker.inStrikePhase = false;
            if (attacker.ko) return;
            if (attacker.attackQueue.length > 0) {
              const next = attacker.attackQueue.shift();
              this.executeAttackNow(next);
              return;
            }
            const retreatWait = attacker.side === "player" ? 640 : 260;
            attacker.returnTimer = this.time.delayedCall(retreatWait, () => {
              attacker.returnTimer = null;
              if (attacker.ko || attacker.inStrikePhase) return;
              this.retreatToHome(attacker);
            });
          });
        }
      });
    }
    executeClashInteraction(attacker, defender, params) {
      const dir = attacker.side === "player" ? 1 : -1;
      const aInfo = getFighterInfo(attacker.fighterId);
      const dInfo = getFighterInfo(defender.fighterId);
      this.tweens.killTweensOf(attacker.sprite);
      this.tweens.killTweensOf(defender.sprite);
      attacker.busy = true;
      attacker.inStrikePhase = true;
      defender.busy = true;
      attacker.sprite.setDepth(14);
      defender.sprite.setDepth(13);
      const clashX = this.arenaCenterX;
      const clashY = this.groundY - 120 * this.fighterScale;
      const offset = Math.round(44 * this.fighterScale);
      attacker.sprite.setFlipX(dir < 0);
      defender.sprite.setFlipX(dir > 0);
      attacker.sprite.setScale(attacker.baseScale * aInfo.sheetScaleComp);
      defender.sprite.setScale(defender.baseScale * dInfo.sheetScaleComp);
      attacker.sprite.play(`${attacker.fighterId}_attack_anim`, true);
      defender.sprite.play(`${defender.fighterId}_attack_anim`, true);
      audio.playSfx("whoosh");
      this.tweens.add({
        targets: attacker.sprite,
        x: clashX - dir * offset,
        angle: dir * 14,
        duration: 100,
        ease: "Cubic.easeOut",
        onUpdate: () => this.syncShadow(attacker)
      });
      this.tweens.add({
        targets: defender.sprite,
        x: clashX + dir * offset,
        angle: -dir * 14,
        duration: 100,
        ease: "Cubic.easeOut",
        onUpdate: () => this.syncShadow(defender),
        onComplete: () => {
          if (attacker.ko || defender.ko) return;
          audio.playSfx("clang");
          this.triggerHitStop(55);
          this.cameras.main.shake(220, 0.015);
          this.spawnHitstopFlash(clashX, clashY, true);
          this.spawnShockwaveRing(clashX, clashY, 16777215, 4.6, 10);
          this.spawnShockwaveRing(clashX, clashY, 16436245, 3.4, 7);
          this.spawnImpactParticles(clashX, clashY, 16638023, 28);
          this.spawnWeaponSlashArc(clashX, clashY, dir, 3718648, 130, 22, -32);
          this.spawnWeaponSlashArc(clashX, clashY, -dir, 16347926, 130, 22, 32);
          this.spawnFloatingCallout(
            clashX,
            Math.max(62, this.groundY - 340 * this.fighterScale),
            "CLASH!",
            "#fef08a",
            46
          );
          this.time.delayedCall(120, () => {
            if (!defender.ko) {
              this.playHitReaction(defender, params.damage, params.skillTier, params.isCrit, this.getComboVfxMult());
              defender.busy = false;
            }
            attacker.inStrikePhase = false;
            if (attacker.attackQueue.length > 0 && !attacker.ko) {
              const next = attacker.attackQueue.shift();
              this.executeAttackNow(next);
            } else {
              attacker.returnTimer = this.time.delayedCall(560, () => {
                attacker.returnTimer = null;
                if (!attacker.ko && !attacker.inStrikePhase) this.retreatToHome(attacker);
              });
            }
          });
        }
      });
    }
    retreatToHome(rig) {
      const info = getFighterInfo(rig.fighterId);
      rig.engaged = false;
      rig.sprite.setFlipX(rig.side === "bot");
      this.tweens.add({
        targets: rig.sprite,
        x: rig.homeX,
        y: rig.homeY,
        angle: 0,
        duration: 185,
        ease: "Quad.easeInOut",
        onUpdate: () => this.syncShadow(rig),
        onComplete: () => {
          if (!rig.ko && !rig.inStrikePhase) {
            rig.sprite.anims.stop();
            rig.sprite.setTexture(info.spriteKey);
            rig.sprite.setScale(rig.baseScale);
            rig.sprite.setDepth(rig.side === "player" ? 10 : 9);
            rig.sprite.setFlipX(rig.side === "bot");
            rig.sprite.y = rig.homeY;
            rig.sprite.angle = 0;
            rig.busy = false;
            this.syncShadow(rig);
          }
        }
      });
    }
    spawnPatternBonusVfx(pattern, defender, dir, color, vfxMult) {
      const tx = defender.homeX;
      const ty = defender.homeY - 120 * defender.baseScale;
      if (pattern === "jump_cleave") {
        this.spawnWeaponSlashArc(tx, ty - 18, dir, color, Math.round(165 * vfxMult), Math.round(28 * vfxMult), 68);
        this.spawnShockwaveRing(tx, defender.homeY - 4, color, 3.8 * vfxMult, 8);
        this.spawnGroundCrack(tx, defender.homeY - 2, color, vfxMult);
      } else if (pattern === "dash_through") {
        this.spawnAnimeCutLine(tx, ty, 240 * vfxMult, -14, color);
        this.time.delayedCall(45, () => this.spawnAnimeCutLine(tx, ty - 16, 220 * vfxMult, 26, 16777215));
        this.time.delayedCall(90, () => this.spawnAnimeCutLine(tx, ty + 14, 230 * vfxMult, -38, 16638023));
      } else if (pattern === "rising_flurry") {
        this.spawnWeaponSlashArc(tx, ty + 10, dir, color, Math.round(135 * vfxMult), 22, -45);
        this.time.delayedCall(55, () => {
          this.spawnWeaponSlashArc(tx + 8, ty - 16, -dir, 16777215, Math.round(145 * vfxMult), 22, 35);
        });
        this.time.delayedCall(110, () => {
          this.spawnXSlash(tx, ty, Math.round(125 * vfxMult), color, 18);
        });
      } else if (pattern === "spinning_burst") {
        this.spawnShockwaveRing(tx, ty, color, 4 * vfxMult, 10);
        this.spawnWeaponSlashArc(tx, ty, dir, color, Math.round(150 * vfxMult), 24, 0);
        this.spawnWeaponSlashArc(tx, ty, -dir, 16707722, Math.round(150 * vfxMult), 24, 0);
        this.spawnPetalBurst(tx, ty, [color, 16777215, 16638023], 14);
      }
    }
    flashSpeedlines(alpha = 0.65, duration = 300) {
      if (!this.speedlinesOverlay) return;
      this.tweens.killTweensOf(this.speedlinesOverlay);
      this.speedlinesOverlay.setAlpha(alpha).setAngle(import_phaser.default.Math.Between(-15, 15));
      this.tweens.add({
        targets: this.speedlinesOverlay,
        alpha: 0,
        angle: this.speedlinesOverlay.angle + 12,
        duration,
        ease: "Cubic.easeOut"
      });
    }
    /** Razor-sharp anime cut line cutting cleanly across the target */
    spawnAnimeCutLine(x, y, length, angleDeg, color) {
      const beam = this.add.image(x, y, "vfx_spark_streak").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(angleDeg).setDisplaySize(length * 1.45, 34).setAlpha(0.95).setDepth(21);
      const core = this.add.image(x, y, "vfx_spark_streak").setTint(16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(angleDeg).setDisplaySize(length * 1.35, 13).setAlpha(1).setDepth(22);
      this.tweens.add({
        targets: [beam, core],
        scaleY: 0.05,
        scaleX: beam.scaleX * 1.35,
        alpha: 0,
        duration: 210,
        ease: "Cubic.easeOut",
        onComplete: () => {
          beam.destroy();
          core.destroy();
        }
      });
    }
    /** Glowing energy ground crack under heavy slam impacts */
    spawnGroundCrack(x, y, color, vfxMult = 1) {
      const g = this.add.graphics().setDepth(7).setBlendMode(import_phaser.default.BlendModes.ADD);
      const rays = 6;
      for (let i = 0; i < rays; i++) {
        const a = i * Math.PI * 2 / rays + import_phaser.default.Math.FloatBetween(-0.25, 0.25);
        const len = import_phaser.default.Math.Between(52, 95) * vfxMult;
        const mx = x + Math.cos(a) * len * 0.55 + import_phaser.default.Math.Between(-8, 8);
        const my = y + Math.sin(a) * len * 0.18;
        const ex = x + Math.cos(a) * len;
        const ey = y + Math.sin(a) * len * 0.32;
        g.lineStyle(6, color, 0.65);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(mx, my);
        g.lineTo(ex, ey);
        g.strokePath();
        g.lineStyle(2.5, 16777215, 0.95);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(mx, my);
        g.lineTo(ex, ey);
        g.strokePath();
      }
      this.tweens.add({
        targets: g,
        alpha: 0,
        duration: 580,
        delay: 180,
        ease: "Quad.easeOut",
        onComplete: () => g.destroy()
      });
    }
    spawnPetalBurst(x, y, colors, count = 16) {
      for (let i = 0; i < count; i++) {
        const a = import_phaser.default.Math.FloatBetween(0, Math.PI * 2);
        const dist = import_phaser.default.Math.Between(70, 210);
        const p = this.add.image(x, y, "vfx_petal").setTint(colors[i % colors.length]).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(import_phaser.default.Math.FloatBetween(0.45, 0.95)).setAngle(import_phaser.default.Math.Between(0, 360)).setDepth(21);
        this.tweens.add({
          targets: p,
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist - 30,
          angle: p.angle + import_phaser.default.Math.Between(-240, 240),
          alpha: 0,
          scale: 0.15,
          duration: import_phaser.default.Math.Between(380, 680),
          ease: "Cubic.easeOut",
          onComplete: () => p.destroy()
        });
      }
    }
    spawnChargeFlash(x, y, color, scale) {
      const glow = this.add.image(x, y, "vfx_glow").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(0.45 * scale).setAlpha(0.95).setDepth(17);
      this.tweens.add({
        targets: glow,
        scale: 2.1 * scale,
        alpha: 0,
        duration: 220,
        ease: "Cubic.easeOut",
        onComplete: () => glow.destroy()
      });
    }
    spawnHitstopFlash(x, y, ultimate) {
      const flash = this.add.image(x, y, "vfx_star").setTint(ultimate ? 16707722 : 16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(ultimate ? 4.2 : 2.4).setAlpha(1).setDepth(22);
      this.tweens.add({
        targets: flash,
        scale: ultimate ? 7.2 : 4.2,
        angle: 55,
        alpha: 0,
        duration: ultimate ? 250 : 155,
        ease: "Cubic.easeOut",
        onComplete: () => flash.destroy()
      });
    }
    spawnSpeedTrail(attacker, fromX, toX, color, count) {
      const info = getFighterInfo(attacker.fighterId);
      const dir = attacker.side === "player" ? 1 : -1;
      const trailFromX = Math.abs(toX - fromX) < 24 ? toX - dir * Math.round(56 * this.fighterScale) : fromX;
      for (let i = 0; i < count; i++) {
        const t = (i + 1) / (count + 1);
        const gx = import_phaser.default.Math.Linear(trailFromX, toX, t);
        const ghost = this.add.sprite(gx, attacker.homeY - 6, info.spriteKey).setOrigin(0.5, 1).setScale(attacker.baseScale).setFlipX(attacker.side === "bot").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.56 - i * 0.06).setDepth(8);
        this.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 190 + i * 35,
          onComplete: () => ghost.destroy()
        });
      }
    }
    spawnGroundDust(x, y, dir, count) {
      for (let i = 0; i < count; i++) {
        const puff = this.add.image(x + import_phaser.default.Math.Between(-20, 20), y - import_phaser.default.Math.Between(2, 12), "vfx_dot").setTint(16113331).setAlpha(0.76).setScale(import_phaser.default.Math.FloatBetween(0.45, 0.96)).setDepth(12);
        this.tweens.add({
          targets: puff,
          x: puff.x + dir * import_phaser.default.Math.Between(22, 72) + import_phaser.default.Math.Between(-16, 16),
          y: puff.y - import_phaser.default.Math.Between(12, 42),
          scale: 0.14,
          alpha: 0,
          duration: import_phaser.default.Math.Between(240, 400),
          ease: "Quad.easeOut",
          onComplete: () => puff.destroy()
        });
      }
    }
    /** Tapered anime crescent slash using smooth pre-rendered bloom texture */
    spawnWeaponSlashArc(x, y, dir, color, radius, _thickness, angleTilt = -18) {
      const baseScale = radius / 108 * 1.15;
      const outer = this.add.image(x, y, "vfx_slash_crescent").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(dir > 0 ? angleTilt : -angleTilt).setScale(dir > 0 ? baseScale * 0.58 : -baseScale * 0.58, baseScale * 0.62).setAlpha(0.95).setDepth(19);
      const core = this.add.image(x, y, "vfx_slash_crescent").setTint(16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(dir > 0 ? angleTilt : -angleTilt).setScale(dir > 0 ? baseScale * 0.5 : -baseScale * 0.5, baseScale * 0.52).setAlpha(1).setDepth(20);
      this.tweens.add({
        targets: [outer, core],
        scaleX: dir > 0 ? baseScale * 1.42 : -baseScale * 1.42,
        scaleY: baseScale * 1.38,
        angle: outer.angle + dir * 38,
        alpha: 0,
        duration: 240,
        ease: "Cubic.easeOut",
        onComplete: () => {
          outer.destroy();
          core.destroy();
        }
      });
    }
    flashUltimateDim() {
      if (!this.dimOverlay) return;
      this.tweens.killTweensOf(this.dimOverlay);
      this.tweens.add({
        targets: this.dimOverlay,
        alpha: 0.68,
        duration: 80,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.time.delayedCall(300, () => {
            if (!this.dimOverlay || !this.dimOverlay.active) return;
            this.tweens.add({
              targets: this.dimOverlay,
              alpha: 0,
              duration: 300,
              ease: "Quad.easeIn"
            });
          });
        }
      });
    }
    flashScreenWhite(alpha = 0.55, duration = 220) {
      if (!this.flashOverlay) return;
      this.tweens.killTweensOf(this.flashOverlay);
      this.flashOverlay.setAlpha(alpha);
      this.tweens.add({
        targets: this.flashOverlay,
        alpha: 0,
        duration,
        ease: "Quad.easeOut"
      });
    }
    spawnShockwaveRing(x, y, color, maxScale = 3.6, _thickness = 8) {
      const targetScale = maxScale * 0.36;
      const ring = this.add.image(x, y, "vfx_ring_soft").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(targetScale * 0.18).setAlpha(0.98).setDepth(17);
      this.tweens.add({
        targets: ring,
        scale: targetScale,
        alpha: 0,
        duration: 340,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
    }
    spawnLightningBolt(x, topY, bottomY, color, width = 10) {
      const bolt = this.add.graphics().setDepth(20).setBlendMode(import_phaser.default.BlendModes.ADD);
      const segs = 8;
      const dy = (bottomY - topY) / segs;
      const drawPath = (lineW, col, alpha) => {
        bolt.lineStyle(lineW, col, alpha);
        bolt.beginPath();
        bolt.moveTo(x, topY);
        let cx = x;
        for (let i = 1; i < segs; i++) {
          cx = x + import_phaser.default.Math.Between(-38, 38);
          bolt.lineTo(cx, topY + dy * i);
        }
        bolt.lineTo(x, bottomY);
        bolt.strokePath();
      };
      drawPath(width * 2.6, color, 0.55);
      drawPath(width, 16777215, 1);
      this.tweens.add({
        targets: bolt,
        alpha: 0,
        duration: 310,
        ease: "Quad.easeOut",
        onComplete: () => bolt.destroy()
      });
    }
    /** Raining & bursting shower of light particles across the entire arena for Ultimates */
    spawnArenaParticleShower(centerX, groundY, colors, count = 48) {
      for (let i = 0; i < count; i++) {
        const sx = centerX + import_phaser.default.Math.Between(-340, 340);
        const sy = import_phaser.default.Math.Between(0, Math.max(40, groundY - 220));
        const p = this.add.image(sx, sy, i % 2 === 0 ? "vfx_star" : "vfx_dot").setTint(colors[i % colors.length]).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(import_phaser.default.Math.FloatBetween(0.45, 1.15)).setAlpha(0.95).setDepth(21);
        this.tweens.add({
          targets: p,
          x: sx + import_phaser.default.Math.Between(-90, 90),
          y: groundY + import_phaser.default.Math.Between(-30, 30),
          angle: import_phaser.default.Math.Between(-360, 360),
          alpha: 0,
          scale: 0.1,
          duration: import_phaser.default.Math.Between(420, 820),
          delay: import_phaser.default.Math.Between(0, 180),
          ease: "Quad.easeIn",
          onComplete: () => p.destroy()
        });
      }
    }
    spawnRogueClones(attacker, defenderX, count) {
      const info = getFighterInfo("rogue");
      for (let i = 0; i < count; i++) {
        const offsetX = count >= 4 ? (i % 2 === 0 ? -95 : 95) + (i - 1.5) * 24 : i === 0 ? -80 : 80;
        const cx = defenderX + offsetX;
        const ghost = this.add.sprite(cx, attacker.homeY, info.spriteKey).setOrigin(0.5, 1).setScale(attacker.baseScale).setFlipX(cx > defenderX).setTint(i % 2 === 0 ? 11032055 : 16007006).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.82).setDepth(13);
        this.tweens.add({
          targets: ghost,
          alpha: 0,
          x: defenderX + (cx < defenderX ? 24 : -24),
          y: attacker.homeY - 22,
          duration: 320 + i * 55,
          onComplete: () => ghost.destroy()
        });
      }
    }
    spawnMagicCircle(x, y, tier, overrideColor) {
      const outerColor = overrideColor ?? (tier === 3 ? 16638023 : tier === 2 ? 3718648 : 11032055);
      const scaleBase = (tier === 3 ? 2.15 : tier === 2 ? 1.45 : 1.05) * this.fighterScale;
      const rune = this.add.image(x, y, "vfx_magic_rune").setTint(outerColor).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(scaleBase * 0.5, scaleBase * 0.17).setAlpha(0.96).setDepth(7);
      this.tweens.add({
        targets: rune,
        scaleX: scaleBase * 1.25,
        scaleY: scaleBase * 0.42,
        angle: tier === 3 ? 160 : 95,
        alpha: 0,
        duration: tier === 3 ? 780 : 480,
        ease: "Cubic.easeOut",
        onComplete: () => rune.destroy()
      });
    }
    spawnPaladinAura(x, y, ultimate) {
      const ring = this.add.circle(x, y, ultimate ? 62 : 42, 16707722, ultimate ? 0.5 : 0.34).setStrokeStyle(ultimate ? 10 : 7, 16436245, 0.98).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(12);
      this.tweens.add({
        targets: ring,
        scale: ultimate ? 5.2 : 3.4,
        alpha: 0,
        duration: ultimate ? 520 : 360,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
    }
    spawnClassSkillVfx(cls, attacker, defender, tier, dir, vfxMult) {
      const info = getFighterInfo(cls);
      const startX = attacker.sprite.x + dir * 48 * attacker.baseScale;
      const startY = attacker.homeY - 125 * attacker.baseScale;
      const endX = defender.homeX;
      const endY = defender.homeY - 125 * defender.baseScale;
      if (tier === 1) {
        this.spawnShockwaveRing(endX, endY, info.accentHex, 2.8 * vfxMult, 7);
      } else if (tier === 2) {
        this.spawnShockwaveRing(endX, endY, info.accentHex, 4.4 * vfxMult, 10);
        this.time.delayedCall(80, () => {
          if (!defender.ko) {
            this.spawnImpactParticles(endX + import_phaser.default.Math.Between(-24, 24), endY, 16777215, Math.round(18 * vfxMult));
          }
        });
      } else {
        this.flashScreenWhite(0.38, 220);
        this.spawnMagicCircle(endX, defender.homeY - 2, 3, info.accentHex);
        this.spawnArenaParticleShower(endX, defender.homeY, [16777215, 16638023, info.accentHex], Math.round(48 * vfxMult));
      }
      if (cls === "knight") {
        if (tier === 1) {
          this.spawnWeaponSlashArc(endX - dir * 18, endY, dir, 3718648, Math.round(132 * vfxMult), Math.round(22 * vfxMult), -24);
          this.spawnSwordWave(startX, startY, endX, dir, 3718648, Math.round(96 * vfxMult), Math.round(18 * vfxMult));
        } else if (tier === 2) {
          this.spawnWeaponSlashArc(endX - dir * 16, endY - 12, dir, 3718648, Math.round(162 * vfxMult), Math.round(26 * vfxMult), -32);
          this.spawnSwordWave(startX, startY - 12, endX, dir, 3718648, Math.round(118 * vfxMult), Math.round(22 * vfxMult));
          this.time.delayedCall(85, () => {
            this.spawnWeaponSlashArc(endX - dir * 10, endY + 10, dir, 16436245, Math.round(176 * vfxMult), Math.round(28 * vfxMult), 28);
            this.spawnSwordWave(startX + dir * 14, startY + 12, endX, dir, 16436245, Math.round(132 * vfxMult), Math.round(24 * vfxMult));
          });
        } else {
          this.spawnWeaponSlashArc(endX - dir * 12, endY, dir, 16638023, Math.round(220 * vfxMult), 34, -35);
          this.spawnHolyPillar(endX, defender.homeY, Math.round(230 * vfxMult), defender.homeY + 25);
          this.spawnGiantSkySword(endX, defender.homeY, vfxMult * 1.15);
          this.time.delayedCall(75, () => this.spawnGiantSkySword(endX - 78, defender.homeY + 4, vfxMult * 0.85));
          this.time.delayedCall(140, () => this.spawnGiantSkySword(endX + 78, defender.homeY + 4, vfxMult * 0.85));
          this.spawnLightningBolt(endX - 90, 0, defender.homeY - 10, 16638023, 13);
          this.spawnLightningBolt(endX + 90, 0, defender.homeY - 10, 3718648, 12);
          this.spawnLightningBolt(endX, 0, defender.homeY - 10, 16777215, 11);
          this.spawnGroundCrack(endX, defender.homeY - 2, 16638023, vfxMult * 1.35);
          this.spawnShockwaveRing(endX, defender.homeY - 10, 16436245, 7.2 * vfxMult, 14);
          this.spawnShockwaveRing(endX, defender.homeY - 10, 16777215, 5.6 * vfxMult, 10);
          this.spawnPetalBurst(endX, endY, [16638023, 3718648, 16777215], 22);
        }
        return;
      }
      if (cls === "mage") {
        if (tier === 1) {
          this.spawnFireball(startX, startY, endX, endY, Math.round(34 * vfxMult), 16347926);
        } else if (tier === 2) {
          this.spawnFireball(startX, startY - 22, endX, endY - 14, Math.round(40 * vfxMult), 11032055);
          this.time.delayedCall(80, () => {
            this.spawnFireball(startX, startY + 18, endX, endY + 12, Math.round(44 * vfxMult), 3718648);
          });
          this.spawnLightningBolt(endX, 0, endY, 3718648, 11);
        } else {
          for (let i = 0; i < 6; i++) {
            this.time.delayedCall(i * 55, () => {
              const tx = endX + (i - 2.5) * 34;
              const mx = tx - dir * 165;
              const my = -20;
              const tailAngle = import_phaser.default.Math.RadToDeg(Math.atan2(defender.homeY - my, tx - mx));
              const tail = this.add.image(mx, my, "vfx_spark_streak").setTint(16347926).setBlendMode(import_phaser.default.BlendModes.ADD).setOrigin(0.9, 0.5).setAngle(tailAngle).setDisplaySize(170, 54).setDepth(18);
              const meteor = this.add.image(mx, my, "vfx_glow").setTint(16347926).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(1.15).setDepth(19);
              const core = this.add.circle(mx, my, 20, 16777215, 1).setDepth(20);
              this.tweens.add({
                targets: [tail, meteor, core],
                x: tx,
                y: defender.homeY - 18,
                duration: 185,
                ease: "Quad.easeIn",
                onComplete: () => {
                  this.spawnShockwaveRing(tx, defender.homeY - 12, 11032055, 4.2 * vfxMult, 8);
                  this.spawnImpactParticles(tx, defender.homeY - 24, 16347926, 16);
                  if (i === 2) this.spawnGroundCrack(endX, defender.homeY - 2, 11032055, vfxMult * 1.3);
                  tail.destroy();
                  meteor.destroy();
                  core.destroy();
                }
              });
            });
          }
          const pillarH = defender.homeY + 28;
          const pillar = this.add.image(endX, pillarH * 0.5, "vfx_beam_soft").setTint(8141549).setBlendMode(import_phaser.default.BlendModes.ADD).setDisplaySize(Math.round(240 * vfxMult), pillarH).setAlpha(0.85).setDepth(16);
          const pillarCore = this.add.image(endX, pillarH * 0.5, "vfx_beam_soft").setTint(3718648).setBlendMode(import_phaser.default.BlendModes.ADD).setDisplaySize(Math.round(110 * vfxMult), pillarH).setAlpha(1).setDepth(17);
          this.spawnLightningBolt(endX, 0, defender.homeY - 10, 3718648, 14);
          this.spawnLightningBolt(endX - 62, 0, defender.homeY - 10, 12616956, 11);
          this.spawnLightningBolt(endX + 62, 0, defender.homeY - 10, 16638023, 11);
          this.tweens.add({
            targets: [pillar, pillarCore],
            scaleX: 0.05,
            alpha: 0,
            duration: 540,
            ease: "Cubic.easeOut",
            onComplete: () => {
              pillar.destroy();
              pillarCore.destroy();
            }
          });
        }
        return;
      }
      if (cls === "rogue") {
        if (tier === 1) {
          this.spawnWeaponSlashArc(endX - dir * 10, endY, dir, 6220500, Math.round(126 * vfxMult), Math.round(20 * vfxMult), -30);
          this.spawnShurikenBurst(startX, startY, endX, endY, dir, 3);
          this.spawnXSlash(endX, endY, Math.round(96 * vfxMult), 6220500, Math.round(14 * vfxMult));
        } else if (tier === 2) {
          this.spawnShurikenBurst(startX, startY, endX, endY, dir, 5);
          this.spawnXSlash(endX, endY, Math.round(142 * vfxMult), 12616956, Math.round(18 * vfxMult));
          this.time.delayedCall(85, () => {
            this.spawnXSlash(endX + 10, endY - 10, Math.round(156 * vfxMult), 16007006, Math.round(18 * vfxMult));
          });
        } else {
          const cutColors = [11032055, 16007006, 6220500, 16638023];
          for (let i = 0; i < 8; i++) {
            this.time.delayedCall(i * 32, () => {
              const ox = endX + import_phaser.default.Math.Between(-55, 55);
              const oy = endY + import_phaser.default.Math.Between(-45, 45);
              const ang = import_phaser.default.Math.Between(-75, 75);
              this.spawnAnimeCutLine(ox, oy, 290 * vfxMult, ang, cutColors[i % cutColors.length]);
            });
          }
          this.time.delayedCall(260, () => {
            this.spawnShockwaveRing(endX, endY, 16007006, 6.8 * vfxMult, 14);
            this.spawnShockwaveRing(endX, endY, 11032055, 5.2 * vfxMult, 10);
            this.spawnPetalBurst(endX, endY, [16007006, 12616956, 16777215], 24);
            this.spawnImpactParticles(endX, endY, 16007006, 28);
          });
          this.spawnXSlash(endX, endY, Math.round(210 * vfxMult), 11032055, 26);
          this.spawnLightningBolt(endX - 50, 0, defender.homeY - 10, 12616956, 11);
          this.spawnLightningBolt(endX + 50, 0, defender.homeY - 10, 16007006, 11);
        }
        return;
      }
      if (cls === "paladin") {
        if (tier === 1) {
          this.spawnWeaponSlashArc(endX - dir * 14, endY, dir, 16638023, Math.round(138 * vfxMult), Math.round(22 * vfxMult), 16);
          this.spawnHolyPillar(endX, defender.homeY, Math.round(105 * vfxMult), defender.homeY + 10);
        } else if (tier === 2) {
          this.spawnHolyPiercingBeam(startX, startY, endX + dir * 140, endY, Math.round(54 * vfxMult), 16638023);
          this.time.delayedCall(80, () => {
            this.spawnHolyPillar(endX, defender.homeY, Math.round(150 * vfxMult), defender.homeY + 10);
          });
        } else {
          this.spawnPaladinAura(attacker.sprite.x, startY, true);
          this.spawnHolyPiercingBeam(startX - dir * 14, startY, endX + dir * 320, endY, Math.round(118 * vfxMult), 16707722);
          this.spawnHolyPillar(endX, defender.homeY, Math.round(225 * vfxMult), defender.homeY + 20);
          this.spawnLightningBolt(endX - 65, 0, defender.homeY - 10, 16638023, 13);
          this.spawnLightningBolt(endX + 65, 0, defender.homeY - 10, 16777215, 12);
          this.spawnShockwaveRing(endX, endY, 16707722, 6.8 * vfxMult, 14);
        }
        return;
      }
      if (cls === "goblin") {
        this.spawnWeaponSlashArc(endX - dir * 16, endY - 8, dir, 16347926, tier >= 2 ? 158 : 126, tier >= 2 ? 26 : 20, -38);
        if (tier >= 2) {
          this.time.delayedCall(85, () => {
            this.spawnWeaponSlashArc(endX - dir * 12, endY + 12, dir, 15680580, 168, 28, 25);
            this.spawnShockwaveRing(endX, defender.homeY - 12, 16347926, 4.6, 10);
          });
        }
        this.spawnGroundDust(endX, defender.homeY, dir, 10);
        return;
      }
      if (cls === "skeleton") {
        const count = tier >= 2 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          this.time.delayedCall(i * 60, () => {
            this.spawnBoneArrow(
              startX,
              startY + (i - (count - 1) / 2) * 22,
              endX,
              endY + (i - (count - 1) / 2) * 18,
              dir,
              tier >= 2 ? 3462041 : 16707722
            );
          });
        }
        return;
      }
      if (cls === "darkmage") {
        this.spawnFireball(startX, startY - 10, endX, endY, tier >= 2 ? 38 : 30, 8141549);
        if (tier >= 2) {
          this.time.delayedCall(85, () => {
            this.spawnFireball(startX, startY + 14, endX, endY + 8, 38, 12616956);
            this.spawnLightningBolt(endX, 0, defender.homeY - 10, 11032055, 12);
          });
        }
        return;
      }
      if (cls === "golem") {
        this.spawnShockwaveRing(endX, defender.homeY - 8, 16096779, 5.8, 13);
        this.spawnShockwaveRing(endX, defender.homeY - 8, 16707722, 4, 9);
        this.spawnGroundDust(endX, defender.homeY, dir, 18);
        this.spawnGroundDust(endX, defender.homeY, -dir, 14);
        for (let i = 0; i < 12; i++) {
          const rock = this.add.rectangle(
            endX + import_phaser.default.Math.Between(-45, 45),
            defender.homeY - 10,
            import_phaser.default.Math.Between(14, 24),
            import_phaser.default.Math.Between(14, 22),
            i % 2 === 0 ? 10265519 : 16096779,
            1
          ).setDepth(18);
          this.tweens.add({
            targets: rock,
            x: rock.x + import_phaser.default.Math.Between(-130, 130),
            y: rock.y - import_phaser.default.Math.Between(80, 185),
            angle: import_phaser.default.Math.Between(-280, 280),
            alpha: 0,
            duration: import_phaser.default.Math.Between(340, 520),
            ease: "Cubic.easeOut",
            onComplete: () => rock.destroy()
          });
        }
      }
    }
    spawnBoneArrow(startX, startY, endX, endY, dir, color) {
      const arrow = this.add.graphics().setDepth(18).setBlendMode(import_phaser.default.BlendModes.ADD);
      arrow.lineStyle(12, color, 0.58);
      arrow.lineBetween(-54 * dir, 0, 26 * dir, 0);
      arrow.lineStyle(5, 16777215, 1);
      arrow.lineBetween(-42 * dir, 0, 26 * dir, 0);
      arrow.fillStyle(color, 1);
      arrow.fillTriangle(26 * dir, -14, 26 * dir, 14, 50 * dir, 0);
      arrow.setPosition(startX, startY);
      this.tweens.add({
        targets: arrow,
        x: endX,
        y: endY,
        duration: 145,
        ease: "Quad.easeIn",
        onComplete: () => {
          this.spawnImpactParticles(endX, endY, color, 14);
          arrow.destroy();
        }
      });
    }
    spawnSwordWave(startX, startY, endX, dir, color, radius, thickness) {
      const wave = this.add.graphics().setDepth(16).setBlendMode(import_phaser.default.BlendModes.ADD);
      wave.lineStyle(thickness * 1.9, color, 0.45);
      wave.beginPath();
      wave.arc(0, 0, radius, -Math.PI * 0.48, Math.PI * 0.48, false);
      wave.strokePath();
      wave.lineStyle(thickness, color, 0.96);
      wave.beginPath();
      wave.arc(0, 0, radius - 3, -Math.PI * 0.44, Math.PI * 0.44, false);
      wave.strokePath();
      wave.lineStyle(Math.max(5, thickness * 0.42), 16777215, 1);
      wave.beginPath();
      wave.arc(0, 0, radius - 7, -Math.PI * 0.36, Math.PI * 0.36, false);
      wave.strokePath();
      wave.setPosition(startX, startY);
      if (dir < 0) wave.setScale(-1, 1);
      this.tweens.add({
        targets: wave,
        x: endX + dir * 48,
        alpha: 0,
        scaleY: 1.48,
        duration: 245,
        ease: "Cubic.easeOut",
        onComplete: () => wave.destroy()
      });
    }
    /** Colossal Heavenly Sky Sword descending straight from top edge of screen! */
    spawnGiantSkySword(targetX, groundY, vfxMult) {
      const scale = 1.45 * Math.min(1.35, vfxMult);
      const sword = this.add.graphics().setDepth(21).setBlendMode(import_phaser.default.BlendModes.ADD);
      sword.fillStyle(16436245, 0.55);
      sword.fillTriangle(-54, -290, 54, -290, 0, 22);
      sword.fillStyle(16777215, 0.98);
      sword.fillTriangle(-24, -276, 24, -276, 0, 4);
      sword.fillStyle(16638023, 0.98);
      sword.fillRoundedRect(-96, -314, 192, 30, 10);
      sword.fillStyle(16096779, 0.95);
      sword.fillRect(-15, -384, 30, 72);
      sword.fillStyle(16777215, 0.98);
      sword.fillCircle(0, -392, 20);
      sword.setScale(scale).setPosition(targetX, -20).setAlpha(0.98);
      this.tweens.add({
        targets: sword,
        y: groundY - 8,
        duration: 165,
        ease: "Cubic.easeIn",
        onComplete: () => {
          this.spawnImpactParticles(targetX, groundY - 24, 16638023, 38);
          this.spawnGroundDust(targetX, groundY, 1, 12);
          this.spawnGroundDust(targetX, groundY, -1, 12);
          this.tweens.add({
            targets: sword,
            alpha: 0,
            scaleX: scale * 1.45,
            duration: 420,
            delay: 120,
            ease: "Quad.easeOut",
            onComplete: () => sword.destroy()
          });
        }
      });
    }
    spawnFireball(startX, startY, endX, endY, radius, color) {
      const halo = this.add.circle(startX, startY, radius * 1.6, color, 0.35).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(15);
      const orb = this.add.circle(startX, startY, radius, color, 0.96).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(16);
      const inner = this.add.circle(startX, startY, radius * 0.55, 16777215, 1).setDepth(17);
      this.tweens.add({
        targets: [halo, orb, inner],
        x: endX,
        y: endY,
        scale: 1.65,
        duration: 165,
        ease: "Quad.easeIn",
        onComplete: () => {
          this.spawnImpactParticles(endX, endY, color, 18);
          halo.destroy();
          orb.destroy();
          inner.destroy();
        }
      });
    }
    spawnShurikenBurst(startX, startY, endX, endY, dir, count) {
      for (let i = 0; i < count; i++) {
        const star = this.add.image(startX, startY + (i - (count - 1) / 2) * 20, "vfx_star").setTint(i % 2 === 0 ? 3003583 : 12616956).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(1.65).setDepth(17);
        this.tweens.add({
          targets: star,
          x: endX,
          y: endY + (i - (count - 1) / 2) * 16,
          angle: 620 * dir,
          duration: 155 + i * 24,
          onComplete: () => star.destroy()
        });
      }
    }
    spawnXSlash(x, y, size, color, _thickness) {
      this.spawnAnimeCutLine(x, y, size * 1.9, 42, color);
      this.spawnAnimeCutLine(x, y, size * 1.9, -42, 16777215);
    }
    spawnHolyPillar(x, groundY, width, height) {
      const outer = this.add.image(x, groundY - height * 0.5, "vfx_beam_soft").setTint(16436245).setBlendMode(import_phaser.default.BlendModes.ADD).setDisplaySize(width * 1.6, height).setAlpha(0.75).setDepth(15);
      const core = this.add.image(x, groundY - height * 0.5, "vfx_beam_soft").setTint(16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setDisplaySize(width * 0.72, height).setAlpha(1).setDepth(17);
      this.tweens.add({
        targets: [outer, core],
        scaleX: 0.04,
        alpha: 0,
        duration: 460,
        ease: "Cubic.easeOut",
        onComplete: () => {
          outer.destroy();
          core.destroy();
        }
      });
    }
    spawnHolyPiercingBeam(startX, startY, endX, endY, thickness, color) {
      const len = import_phaser.default.Math.Distance.Between(startX, startY, endX, endY);
      const ang = import_phaser.default.Math.RadToDeg(Math.atan2(endY - startY, endX - startX)) + 90;
      const midX = (startX + endX) * 0.5;
      const midY = (startY + endY) * 0.5;
      const outer = this.add.image(midX, midY, "vfx_beam_soft").setTint(color).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(ang).setDisplaySize(thickness * 1.75, len).setAlpha(0.88).setDepth(18);
      const core = this.add.image(midX, midY, "vfx_beam_soft").setTint(16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(ang).setDisplaySize(thickness * 0.72, len).setAlpha(1).setDepth(19);
      this.tweens.add({
        targets: [outer, core],
        scaleX: 0.04,
        alpha: 0,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => {
          outer.destroy();
          core.destroy();
        }
      });
    }
    playParryEffect(defender, incomingDir) {
      const px = defender.sprite.x - incomingDir * 32 * defender.baseScale;
      const py = defender.homeY - 125 * defender.baseScale;
      audio.playSfx("clang");
      this.triggerHitStop(50);
      this.cameras.main.shake(150, 9e-3);
      this.tweens.add({
        targets: defender.sprite,
        x: defender.sprite.x + incomingDir * 16,
        angle: -incomingDir * 12,
        duration: 95,
        yoyo: true,
        ease: "Quad.easeOut",
        onUpdate: () => this.syncShadow(defender),
        onComplete: () => {
          if (!defender.ko && !defender.busy) {
            defender.sprite.angle = 0;
          }
        }
      });
      const shield = this.add.circle(px, py, 82 * defender.baseScale, 3718648, 0.34).setStrokeStyle(9, 14742270, 1).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(19);
      this.tweens.add({
        targets: shield,
        scale: 2.1,
        alpha: 0,
        duration: 300,
        ease: "Cubic.easeOut",
        onComplete: () => shield.destroy()
      });
      this.spawnHitstopFlash(px, py, false);
      this.spawnShockwaveRing(px, py, 3718648, 3.6, 8);
      this.spawnImpactParticles(px, py, 16707722, 24);
    }
    playHitReaction(defender, damage, tier, isCrit, vfxMult = 1) {
      if (defender.ko) return;
      const knockDir = defender.side === "bot" ? 1 : -1;
      const heavy = tier >= 2 || isCrit;
      defender.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
      this.time.delayedCall(tier === 3 ? 160 : heavy ? 130 : 100, () => {
        if (defender.sprite && defender.sprite.active) {
          defender.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      });
      const push = tier === 3 ? 86 : heavy ? 62 : 38;
      const popY = tier === 3 ? 34 : heavy ? 18 : 8;
      this.spawnGroundDust(defender.sprite.x, defender.homeY, knockDir, heavy ? 10 : 5);
      let slideDustTick = 0;
      this.tweens.add({
        targets: defender.sprite,
        x: defender.homeX + knockDir * push,
        y: defender.homeY - popY,
        angle: knockDir * (tier === 3 ? 22 : heavy ? 15 : 9),
        duration: heavy ? 130 : 100,
        ease: "Cubic.easeOut",
        onUpdate: () => {
          this.syncShadow(defender);
          slideDustTick += 1;
          if (slideDustTick % 2 === 0) {
            this.spawnGroundDust(defender.sprite.x, defender.homeY, -knockDir, 2);
          }
        },
        onComplete: () => {
          if (defender.ko) return;
          this.tweens.add({
            targets: defender.sprite,
            x: defender.homeX,
            y: defender.homeY,
            angle: 0,
            duration: 180,
            ease: "Quad.easeInOut",
            onUpdate: () => this.syncShadow(defender),
            onComplete: () => {
              if (!defender.ko && !defender.busy) {
                defender.sprite.x = defender.homeX;
                defender.sprite.y = defender.homeY;
                defender.sprite.angle = 0;
                this.syncShadow(defender);
              }
            }
          });
        }
      });
      this.spawnImpactParticles(
        defender.homeX,
        defender.homeY - 125 * defender.baseScale,
        tier === 3 ? 16638023 : heavy ? 16436245 : 16478597,
        Math.round((tier === 3 ? 44 : heavy ? 28 : 16) * vfxMult)
      );
      const headTopY = Math.max(66, defender.homeY - 310 * this.fighterScale);
      this.spawnArcingDamageNumber(
        defender.homeX + import_phaser.default.Math.Between(-16, 16),
        headTopY,
        `-${damage}`,
        knockDir,
        tier === 3 ? "#fde047" : heavy ? "#fef08a" : "#ffffff",
        tier === 3 ? 54 : heavy ? 42 : 32
      );
      if (tier === 3) {
        this.cameras.main.shake(380, 0.024);
      } else if (heavy) {
        this.cameras.main.shake(230, 0.014);
      } else {
        this.cameras.main.shake(105, 6e-3);
      }
    }
    /** Epic K.O. finishing blow: massive white shockwave, parabolic air launch & ground slam, big K.O. text, winner dance! */
    playKo(loserSide) {
      const loser = loserSide === "player" ? this.playerRig : this.botRig;
      const winner = loserSide === "player" ? this.botRig : this.playerRig;
      if (!loser || !winner) return;
      for (const r of [loser, winner]) {
        if (r.returnTimer) {
          r.returnTimer.remove(false);
          r.returnTimer = null;
        }
        r.attackQueue = [];
      }
      loser.ko = true;
      loser.busy = true;
      loser.inStrikePhase = false;
      loser.chargeRing.clear();
      loser.auraRing.clear();
      loser.auraGlow.setAlpha(0);
      const dir = loser.side === "bot" ? 1 : -1;
      const impactX = loser.sprite.x;
      const impactY = loser.homeY - 125 * loser.baseScale;
      this.triggerHitStop(90);
      this.flashScreenWhite(0.75, 320);
      this.flashSpeedlines(0.92, 540);
      this.cameras.main.shake(520, 0.028);
      this.cameras.main.zoomTo(1.1, 140, "Cubic.easeOut");
      this.time.delayedCall(580, () => {
        this.cameras.main.zoomTo(1, 360, "Quad.easeInOut");
      });
      this.spawnShockwaveRing(impactX, impactY, 16777215, 9.5, 16);
      this.spawnShockwaveRing(impactX, impactY, 16707722, 7.2, 12);
      this.spawnShockwaveRing(impactX, impactY, 3718648, 5.2, 9);
      const flash = this.add.image(impactX, impactY, "vfx_glow").setTint(16777215).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(1).setDepth(22);
      this.tweens.add({
        targets: flash,
        scale: 7.8,
        alpha: 0,
        duration: 540,
        ease: "Cubic.easeOut",
        onComplete: () => flash.destroy()
      });
      const rays = this.add.graphics().setPosition(impactX, impactY).setDepth(21).setBlendMode(import_phaser.default.BlendModes.ADD);
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI * 2 / 16;
        const len = i % 2 === 0 ? 240 : 165;
        rays.lineStyle(i % 2 === 0 ? 10 : 6, i % 2 === 0 ? 16707722 : 16777215, 0.96);
        rays.lineBetween(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * len, Math.sin(a) * len);
      }
      this.tweens.add({
        targets: rays,
        scale: 2.1,
        angle: 36,
        alpha: 0,
        duration: 560,
        ease: "Cubic.easeOut",
        onComplete: () => rays.destroy()
      });
      this.spawnImpactParticles(impactX, impactY, 16436245, 52);
      this.spawnArenaParticleShower(this.arenaCenterX, this.groundY, [16777215, 16638023, 3718648], 40);
      this.tweens.killTweensOf(loser.sprite);
      loser.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
      const startX = loser.sprite.x;
      const landX = import_phaser.default.Math.Clamp(startX + dir * 145, 70, this.scale.width - 70);
      const peakHeight = Math.round(195 * Math.max(0.7, this.fighterScale + 0.35));
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 600,
        ease: "Linear",
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          if (t > 0.28) {
            loser.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
          loser.sprite.x = import_phaser.default.Math.Linear(startX, landX, t);
          const arc = -4 * peakHeight * t * (1 - t);
          loser.sprite.y = loser.homeY + arc + t * 14;
          loser.sprite.angle = dir * import_phaser.default.Math.Linear(0, 450, t);
          this.syncShadow(loser);
        },
        onComplete: () => {
          this.cameras.main.shake(240, 0.018);
          this.spawnShockwaveRing(landX, loser.homeY - 4, 16777215, 3.6, 8);
          this.spawnGroundDust(landX, loser.homeY, dir, 14);
          this.spawnGroundDust(landX, loser.homeY, -dir, 14);
          this.tweens.add({
            targets: loser.sprite,
            y: loser.homeY - 26,
            x: landX + dir * 18,
            duration: 120,
            yoyo: true,
            ease: "Quad.easeOut",
            onUpdate: () => this.syncShadow(loser),
            onComplete: () => {
              loser.sprite.y = loser.homeY + 14;
              loser.sprite.alpha = 0.85;
              this.syncShadow(loser);
            }
          });
        }
      });
      this.spawnKoBanner();
      this.time.delayedCall(260, () => {
        this.playVictoryCelebration(winner.side);
      });
    }
    spawnKoBanner() {
      const cy = Math.max(115, this.groundY - 195 * this.fighterScale);
      const label = this.add.text(this.arenaCenterX, cy, "K.O.!", {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: "92px",
        color: "#fde047",
        stroke: "#1e1b4b",
        strokeThickness: 14,
        shadow: { offsetX: 0, offsetY: 8, color: "rgba(15,23,42,0.75)", blur: 10, fill: true }
      }).setOrigin(0.5).setDepth(27).setScale(0.2);
      this.tweens.add({
        targets: label,
        scale: 1.18,
        duration: 240,
        ease: "Back.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: label,
            scale: 1,
            duration: 180,
            ease: "Quad.easeInOut",
            onComplete: () => {
              this.tweens.add({
                targets: label,
                y: cy - 28,
                alpha: 0,
                duration: 550,
                delay: 520,
                ease: "Quad.easeIn",
                onComplete: () => label.destroy()
              });
            }
          });
        }
      });
    }
    playVictoryCelebration(winnerSide) {
      const winner = winnerSide === "player" ? this.playerRig : this.botRig;
      if (!winner || winner.ko) return;
      this.tweens.killTweensOf(winner.sprite);
      winner.busy = true;
      winner.inStrikePhase = false;
      const info = getFighterInfo(winner.fighterId);
      winner.sprite.anims.stop();
      winner.sprite.setTexture(info.spriteKey);
      winner.sprite.setScale(winner.baseScale);
      winner.sprite.setFlipX(winner.side === "bot");
      winner.sprite.setAngle(0);
      this.tweens.add({
        targets: winner.sprite,
        x: winner.homeX,
        duration: 220,
        ease: "Quad.easeOut",
        onUpdate: () => this.syncShadow(winner)
      });
      this.tweens.add({
        targets: winner.sprite,
        y: winner.homeY - 58,
        duration: 210,
        yoyo: true,
        repeat: 6,
        ease: "Sine.easeOut",
        onUpdate: () => this.syncShadow(winner),
        onComplete: () => {
          winner.sprite.y = winner.homeY;
          winner.sprite.angle = 0;
          this.syncShadow(winner);
        }
      });
      this.tweens.add({
        targets: winner.sprite,
        angle: { from: -14, to: 14 },
        duration: 210,
        yoyo: true,
        repeat: 6,
        ease: "Sine.easeInOut"
      });
      const colors = [3718648, 16436245, 4906624, 16020150, 11032055, 16486972];
      for (let i = 0; i < 44; i++) {
        const cx = import_phaser.default.Math.Between(Math.round(this.arenaCenterX - 300), Math.round(this.arenaCenterX + 300));
        const cy = import_phaser.default.Math.Between(20, 110);
        const confetti = this.add.image(cx, cy, i % 2 === 0 ? "vfx_star" : "vfx_dot").setTint(colors[i % colors.length]).setScale(import_phaser.default.Math.FloatBetween(0.42, 0.85)).setDepth(22);
        this.tweens.add({
          targets: confetti,
          y: this.groundY + 45,
          x: cx + import_phaser.default.Math.Between(-95, 95),
          angle: import_phaser.default.Math.Between(-420, 420),
          alpha: 0,
          duration: import_phaser.default.Math.Between(1100, 1950),
          delay: import_phaser.default.Math.Between(0, 420),
          onComplete: () => confetti.destroy()
        });
      }
    }
    spawnImpactParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.24, 0.24);
        const speed = import_phaser.default.Math.Between(95, 255);
        const isStreak = i % 3 !== 0;
        const p = this.add.image(x, y, isStreak ? "vfx_spark_streak" : "vfx_star").setTint(i % 4 === 0 ? 16777215 : color).setBlendMode(import_phaser.default.BlendModes.ADD).setAngle(isStreak ? import_phaser.default.Math.RadToDeg(angle) : import_phaser.default.Math.Between(0, 360)).setScale(
          isStreak ? import_phaser.default.Math.FloatBetween(0.45, 0.95) : import_phaser.default.Math.FloatBetween(0.45, 1.05),
          isStreak ? import_phaser.default.Math.FloatBetween(0.35, 0.72) : import_phaser.default.Math.FloatBetween(0.45, 1.05)
        ).setDepth(20);
        this.tweens.add({
          targets: p,
          x: x + Math.cos(angle) * speed,
          y: y + Math.sin(angle) * speed - 22,
          alpha: 0,
          scaleX: isStreak ? 0.12 : 0.08,
          scaleY: 0.06,
          duration: import_phaser.default.Math.Between(240, 440),
          ease: "Cubic.easeOut",
          onComplete: () => p.destroy()
        });
      }
    }
    spawnArcingDamageNumber(startX, startY, text, driftDir, color, fontSize) {
      const label = this.add.text(startX, startY, text, {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: `${fontSize}px`,
        color,
        stroke: "#1e1b4b",
        strokeThickness: Math.max(6, Math.round(fontSize * 0.2)),
        shadow: { offsetX: 0, offsetY: 4, color: "rgba(15,23,42,0.55)", blur: 4, fill: true }
      }).setOrigin(0.5).setDepth(26).setScale(0.35);
      const driftX = driftDir * import_phaser.default.Math.Between(42, 72);
      const peakHeight = import_phaser.default.Math.Between(62, 86);
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 780,
        ease: "Linear",
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          const arcY = -peakHeight * (1 - Math.pow((t - 0.55) / 0.55, 2) * 0.35) * Math.min(1, t * 2.4);
          label.x = startX + driftX * t;
          label.y = startY + arcY;
          const popScale = t < 0.2 ? import_phaser.default.Math.Linear(0.35, 1.2, t / 0.2) : import_phaser.default.Math.Linear(1.2, 0.94, (t - 0.2) / 0.8);
          label.setScale(popScale);
          if (t > 0.58) {
            label.setAlpha(Math.max(0, 1 - (t - 0.58) / 0.42));
          }
        },
        onComplete: () => label.destroy()
      });
    }
    spawnFloatingCallout(x, y, text, color = "#fde047", fontSize = 34) {
      const label = this.add.text(x, y, text, {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: `${fontSize}px`,
        color,
        stroke: "#1e1b4b",
        strokeThickness: Math.max(6, Math.round(fontSize * 0.2)),
        shadow: { offsetX: 0, offsetY: 4, color: "rgba(15,23,42,0.5)", blur: 5, fill: true }
      }).setOrigin(0.5).setDepth(25).setScale(0.35);
      this.tweens.add({
        targets: label,
        scale: 1.14,
        y: y - 36,
        duration: 230,
        ease: "Back.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: label,
            y: y - 68,
            alpha: 0,
            duration: 480,
            delay: 150,
            ease: "Quad.easeIn",
            onComplete: () => label.destroy()
          });
        }
      });
    }
  };

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/ui.ts
  function formatTime(ms) {
    const totalSec = Math.max(0, ms) / 1e3;
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    const tenths = Math.floor(totalSec * 10 % 10);
    return `${mins}:${secs.toString().padStart(2, "0")}.${tenths}`;
  }
  var GameUI = class {
    constructor(root, cb) {
      __publicField(this, "root");
      __publicField(this, "cb");
      __publicField(this, "lobbyEl");
      __publicField(this, "battleEl");
      __publicField(this, "resultEl");
      __publicField(this, "reviewModalEl");
      // Battle dynamic elements
      __publicField(this, "stageBadgeEl");
      __publicField(this, "comboBadgeEl");
      __publicField(this, "heroHudPillEl");
      __publicField(this, "countdownEl");
      __publicField(this, "qIndexEl");
      __publicField(this, "qKindEl");
      __publicField(this, "qCorrectEl");
      __publicField(this, "qPromptEl");
      __publicField(this, "qSubEl");
      __publicField(this, "qIpaRevealEl");
      __publicField(this, "qSpeakBtn");
      __publicField(this, "optionBtns", []);
      __publicField(this, "playerNameEl");
      __publicField(this, "playerHpFill");
      __publicField(this, "playerHpText");
      __publicField(this, "ultFillEl");
      __publicField(this, "ultTextEl");
      __publicField(this, "ultTrackEl");
      __publicField(this, "botNameEl");
      __publicField(this, "botHpFill");
      __publicField(this, "botHpText");
      __publicField(this, "timerEl");
      __publicField(this, "muteBtn");
      __publicField(this, "selectedLevel", "A1");
      __publicField(this, "selectedDifficulty", "medium");
      __publicField(this, "selectedClass", "knight");
      __publicField(this, "isTouch", false);
      this.root = root;
      this.cb = cb;
      this.isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.buildDom();
    }
    buildDom() {
      this.root.innerHTML = "";
      this.lobbyEl = document.createElement("div");
      this.lobbyEl.className = "screen-layer lobby-screen";
      this.lobbyEl.innerHTML = `
      <div class="lobby-shell">
        <header class="lobby-header">
          <div class="title-badge">
            <span class="title-spark">\u2694\uFE0F</span>
            <h1>\u0110\u1EA4U TR\u01AF\u1EDCNG T\u1EEA V\u1EF0NG</h1>
            <span class="title-spark">\u2728</span>
          </div>
          <p class="subtitle">V\u01B0\u1EE3t \u1EA2i Leo Th\xE1p 1v1 \u2022 Tr\u1EA3 l\u1EDDi nhanh, t\xEDch N\u1ED9 tung Tuy\u1EC7t k\u1EF9 h\u1EA1 g\u1EE5c Boss!</p>
        </header>

        <div class="lobby-grid">
          <section class="clay-card lobby-panel">
            <div class="panel-group">
              <div class="group-label">1. Ch\u1ECDn tr\xECnh \u0111\u1ED9 ti\u1EBFng Anh (CEFR)</div>
              <div class="pill-row" id="level-pills"></div>
            </div>

            <div class="panel-group">
              <div class="group-label">2. Ch\u1ECDn \u0111\u1ED9 kh\xF3 Bot AI</div>
              <div class="pill-row diff-row" id="diff-pills"></div>
            </div>

            <div class="panel-group">
              <div class="group-label">3. Ch\u1ECDn chi\u1EBFn binh c\u1EE7a b\u1EA1n</div>
              <div class="hero-grid" id="hero-cards"></div>
            </div>
          </section>

          <aside class="lobby-side">
            <div class="clay-card stats-card">
              <div class="group-label">\u{1F3C6} H\u1ED3 s\u01A1 Chi\u1EBFn binh</div>
              <div class="hero-progress-box" id="hero-progress-box"></div>
              <div class="stats-grid" id="stats-grid"></div>
            </div>

            <button class="cta-btn" id="start-btn" type="button" aria-label="Start - B\u1EAFt \u0111\u1EA7u Leo Th\xE1p">
              <span class="cta-icon">\u2694\uFE0F</span>
              <span>B\u1EAFt \u0111\u1EA7u Leo Th\xE1p</span>
            </button>

            <div class="clay-card rules-card">
              <div class="group-label">\u{1F4DC} Lu\u1EADt ch\u01A1i V\u01B0\u1EE3t \u1EA2i</div>
              <ul class="rules-list">
                <li><strong>\u0110\u1EA5u li\xEAn ho\xE0n \u0111\u1EBFn K.O.</strong> qua t\u1EEBng \u1EA2i (c\u1EE9 <strong>3 \u1EA3i g\u1EB7p 1 Boss</strong> m\xE1u cao &amp; th\u01B0\u1EDFng x2).</li>
                <li>Tr\u1EA3 l\u1EDDi <strong>\u0111\xFAng &amp; nhanh</strong> \u0111\u1EC3 t\xEDch <strong>COMBO 3 b\u1EADc chi\xEAu</strong> v\xE0 n\u1EA1p \u0111\u1EA7y <strong>Thanh N\u1ED9</strong> tung Tuy\u1EC7t k\u1EF9.</li>
                <li>Th\u1EAFng \u1EA3i \u0111\u1EC3 nh\u1EADn <strong>EXP &amp; Xu</strong>, l\xEAn c\u1EA5p m\u1EDF kh\xF3a <strong>H\xE0o quang V\u0169 kh\xED</strong> v\xE0 h\u1ED3i m\xE1u \u0111\xE1nh ti\u1EBFp ngay!</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    `;
      this.root.appendChild(this.lobbyEl);
      const levelRow = this.lobbyEl.querySelector("#level-pills");
      for (const lv of CEFR_LEVELS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "clay-pill";
        btn.dataset.level = lv.id;
        btn.innerHTML = `<span class="pill-code" style="background:${lv.badgeColor}">${lv.label}</span><span class="pill-desc">${lv.desc}</span>`;
        btn.addEventListener("click", () => this.cb.onSelectLevel(lv.id));
        levelRow.appendChild(btn);
      }
      const diffRow = this.lobbyEl.querySelector("#diff-pills");
      for (const d of DIFFICULTIES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "clay-pill diff-pill";
        btn.dataset.diff = d.id;
        btn.innerHTML = `<strong>${d.label}</strong><small>${d.desc}</small>`;
        btn.addEventListener("click", () => this.cb.onSelectDifficulty(d.id));
        diffRow.appendChild(btn);
      }
      const heroGrid = this.lobbyEl.querySelector("#hero-cards");
      for (const hero of HERO_CLASSES) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "hero-card";
        card.dataset.hero = hero.id;
        card.style.setProperty("--hero-color", hero.color);
        card.innerHTML = `
        <div class="hero-thumb-wrap">
          <img src="${hero.portraitUrl}" alt="${hero.viName}" class="hero-thumb" />
        </div>
        <div class="hero-meta">
          <div class="hero-name">${hero.name} <span>(${hero.viName})</span></div>
          <div class="hero-weapon">\u{1F5E1}\uFE0F ${hero.weapon}</div>
          <div class="hero-skill">\u2728 ${hero.skillDesc}</div>
        </div>
      `;
        card.addEventListener("click", () => this.cb.onSelectClass(hero.id));
        heroGrid.appendChild(card);
      }
      this.lobbyEl.querySelector("#start-btn").addEventListener("click", () => {
        this.cb.onStartMatch();
      });
      this.battleEl = document.createElement("div");
      this.battleEl.className = "screen-layer battle-screen hidden";
      this.battleEl.innerHTML = `
      <div class="battle-top-bar">
        <div class="top-left-cluster">
          <div class="stage-badge" id="stage-badge">\u{1F3F0} \u1EA2i 1 \u2022 A1</div>
          <div class="combo-badge hidden" id="combo-badge">5x COMBO!</div>
        </div>
        <div class="top-actions">
          <div class="hero-hud-pill" id="hero-hud-pill">Lv.1 \u2022 \u{1FA99} 0</div>
          <button type="button" class="icon-btn" id="mute-btn" title="B\u1EADt/T\u1EAFt \xE2m thanh">\u{1F50A}</button>
          <button type="button" class="icon-btn exit-btn" id="exit-btn" title="Tho\xE1t v\u1EC1 s\u1EA3nh">\u{1F3E0} S\u1EA3nh</button>
        </div>
      </div>

      <div class="countdown-banner hidden" id="countdown-banner">3</div>

      <div class="battle-bottom-dock">
        <div class="quiz-box" id="quiz-box">
          <div class="quiz-header">
            <span class="q-pill q-index" id="q-index">C\xE2u #1</span>
            <span class="q-pill q-kind" id="q-kind">Anh \u2192 Vi\u1EC7t</span>
            <span class="q-pill q-correct" id="q-correct">\u0110\xFAng: 0</span>
          </div>

          <div class="quiz-prompt-row">
            <div class="quiz-prompt-main">
              <div class="q-prompt" id="q-prompt">apple</div>
              <div class="q-sub" id="q-sub"></div>
              <div class="q-ipa-reveal" id="q-ipa-reveal"></div>
            </div>
            <button type="button" class="speak-btn" id="q-speak-btn" title="Nghe ph\xE1t \xE2m">\u{1F50A}</button>
          </div>

          <div class="options-grid" id="options-grid">
            ${[0, 1, 2, 3].map(
        (i) => `
              <button type="button" class="opt-btn" data-opt="${i}">
                <span class="opt-num">${i + 1}</span>
                <span class="opt-text"></span>
              </button>
            `
      ).join("")}
          </div>
        </div>

        <div class="status-bar">
          <div class="hp-side player-side">
            <div class="hp-label-row">
              <span class="fighter-tag" id="player-name">B\u1EA1n \u2022 Hi\u1EC7p s\u0129</span>
              <span class="hp-val" id="player-hp-text">100/100</span>
            </div>
            <div class="hp-track"><div class="hp-fill player-fill" id="player-hp-fill"></div></div>
            <div class="ult-row">
              <span class="ult-lbl">\u26A1 N\u1ED9</span>
              <div class="ult-track" id="ult-track"><div class="ult-fill" id="ult-fill"></div></div>
              <span class="ult-val" id="ult-text">0%</span>
            </div>
          </div>

          <div class="timer-pill" id="match-timer">0:00.0</div>

          <div class="hp-side bot-side">
            <div class="hp-label-row">
              <span class="hp-val" id="bot-hp-text">100/100</span>
              <span class="fighter-tag" id="bot-name">Bot \u2022 Ph\xE1p s\u01B0</span>
            </div>
            <div class="hp-track"><div class="hp-fill bot-fill" id="bot-hp-fill"></div></div>
          </div>
        </div>
      </div>
    `;
      this.root.appendChild(this.battleEl);
      this.stageBadgeEl = this.battleEl.querySelector("#stage-badge");
      this.comboBadgeEl = this.battleEl.querySelector("#combo-badge");
      this.heroHudPillEl = this.battleEl.querySelector("#hero-hud-pill");
      this.countdownEl = this.battleEl.querySelector("#countdown-banner");
      this.qIndexEl = this.battleEl.querySelector("#q-index");
      this.qKindEl = this.battleEl.querySelector("#q-kind");
      this.qCorrectEl = this.battleEl.querySelector("#q-correct");
      this.qPromptEl = this.battleEl.querySelector("#q-prompt");
      this.qSubEl = this.battleEl.querySelector("#q-sub");
      this.qIpaRevealEl = this.battleEl.querySelector("#q-ipa-reveal");
      this.qSpeakBtn = this.battleEl.querySelector("#q-speak-btn");
      this.playerNameEl = this.battleEl.querySelector("#player-name");
      this.playerHpFill = this.battleEl.querySelector("#player-hp-fill");
      this.playerHpText = this.battleEl.querySelector("#player-hp-text");
      this.ultFillEl = this.battleEl.querySelector("#ult-fill");
      this.ultTextEl = this.battleEl.querySelector("#ult-text");
      this.ultTrackEl = this.battleEl.querySelector("#ult-track");
      this.botNameEl = this.battleEl.querySelector("#bot-name");
      this.botHpFill = this.battleEl.querySelector("#bot-hp-fill");
      this.botHpText = this.battleEl.querySelector("#bot-hp-text");
      this.timerEl = this.battleEl.querySelector("#match-timer");
      this.muteBtn = this.battleEl.querySelector("#mute-btn");
      this.optionBtns = Array.from(this.battleEl.querySelectorAll(".opt-btn"));
      this.optionBtns.forEach((btn, idx) => {
        btn.addEventListener("click", () => this.cb.onSelectAnswer(idx));
      });
      this.qSpeakBtn.addEventListener("click", () => this.cb.onSpeakPrompt());
      this.muteBtn.addEventListener("click", () => this.cb.onToggleMute());
      this.battleEl.querySelector("#exit-btn").addEventListener("click", () => this.cb.onExitToLobby());
      this.resultEl = document.createElement("div");
      this.resultEl.className = "screen-layer result-screen hidden";
      this.root.appendChild(this.resultEl);
      this.reviewModalEl = document.createElement("div");
      this.reviewModalEl.className = "screen-layer review-modal hidden";
      this.root.appendChild(this.reviewModalEl);
      this.syncLobbySelections();
    }
    setLobbySelections(level, diff, cls) {
      this.selectedLevel = level;
      this.selectedDifficulty = diff;
      this.selectedClass = cls;
      this.syncLobbySelections();
    }
    syncLobbySelections() {
      this.lobbyEl.querySelectorAll("[data-level]").forEach((el) => {
        el.classList.toggle("active", el.dataset.level === this.selectedLevel);
      });
      this.lobbyEl.querySelectorAll("[data-diff]").forEach((el) => {
        el.classList.toggle("active", el.dataset.diff === this.selectedDifficulty);
      });
      this.lobbyEl.querySelectorAll("[data-hero]").forEach((el) => {
        el.classList.toggle("active", el.dataset.hero === this.selectedClass);
      });
    }
    updateStats(stats) {
      const expNeed = getExpForNextLevel(stats.heroLevel);
      const expPct = Math.min(100, Math.round(stats.exp / expNeed * 100));
      const glowTier = getWeaponGlowTier(stats.heroLevel);
      const glowText = glowTier >= 2 ? "\u2728 V\u0169 kh\xED Huy\u1EC1n tho\u1EA1i" : glowTier === 1 ? "\u2728 V\u0169 kh\xED Ph\xE1t s\xE1ng" : "\u{1F512} Lv.2 m\u1EDF H\xE0o quang";
      const progBox = this.lobbyEl.querySelector("#hero-progress-box");
      progBox.innerHTML = `
      <div class="exp-header">
        <span class="lv-tag">C\u1EA5p ${stats.heroLevel}</span>
        <span class="glow-tag ${glowTier > 0 ? "unlocked" : ""}">${glowText}</span>
      </div>
      <div class="exp-track"><div class="exp-fill" style="width:${expPct}%"></div></div>
      <div class="exp-sub">EXP: ${stats.exp}/${expNeed}</div>
    `;
      const grid = this.lobbyEl.querySelector("#stats-grid");
      grid.innerHTML = `
      <div class="stat-item">
        <span class="stat-num">\u{1FA99} ${stats.coins.toLocaleString("vi-VN")}</span>
        <span class="stat-lbl">Xu th\u01B0\u1EDFng</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">\u{1F3F0} \u1EA2i ${stats.highestStage}</span>
        <span class="stat-lbl">\u1EA2i cao nh\u1EA5t</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">${stats.currentStreak} <small>(Max ${stats.bestStreak})</small></span>
        <span class="stat-lbl">Chu\u1ED7i th\u1EAFng</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">${stats.totalScore.toLocaleString("vi-VN")}</span>
        <span class="stat-lbl">T\u1ED5ng \u0111i\u1EC3m</span>
      </div>
    `;
    }
    setMutedIcon(muted) {
      this.muteBtn.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showLobby() {
      this.lobbyEl.classList.remove("hidden");
      this.battleEl.classList.add("hidden");
      this.resultEl.classList.add("hidden");
      this.reviewModalEl.classList.add("hidden");
    }
    showBattle(playerClass, botClass, stage, isBoss, level, heroLevel, coins) {
      const pInfo = getFighterInfo(playerClass);
      const bInfo = getFighterInfo(botClass);
      this.playerNameEl.textContent = `B\u1EA1n \u2022 ${pInfo.viName}`;
      this.botNameEl.textContent = isBoss ? `\u{1F451} BOSS \u2022 ${bInfo.viName}` : `${bInfo.viName}`;
      this.stageBadgeEl.textContent = isBoss ? `\u{1F451} BOSS \u2022 \u1EA2i ${stage} \u2022 ${level}` : `\u{1F3F0} \u1EA2i ${stage} \u2022 ${level}`;
      this.stageBadgeEl.classList.toggle("boss-mode", isBoss);
      this.botHpFill.classList.toggle("boss-fill", isBoss);
      this.heroHudPillEl.textContent = `Lv.${heroLevel} \u2022 \u{1FA99} ${coins}`;
      this.lobbyEl.classList.add("hidden");
      this.battleEl.classList.remove("hidden");
      this.resultEl.classList.add("hidden");
      this.reviewModalEl.classList.add("hidden");
      this.updateCombo(0);
    }
    showCountdown(text) {
      if (!text) {
        this.countdownEl.classList.add("hidden");
        return;
      }
      this.countdownEl.textContent = text;
      this.countdownEl.classList.remove("hidden");
      this.countdownEl.classList.remove("pop");
      void this.countdownEl.offsetWidth;
      this.countdownEl.classList.add("pop");
    }
    renderQuestion(q, correctCount) {
      this.qIndexEl.textContent = `C\xE2u #${q.index}`;
      this.qKindEl.textContent = q.kindLabel;
      this.qCorrectEl.textContent = `\u0110\xFAng: ${correctCount}`;
      this.qPromptEl.textContent = q.prompt;
      this.qSubEl.textContent = q.subPrompt || "";
      this.qIpaRevealEl.textContent = "";
      this.qIpaRevealEl.classList.remove("visible");
      this.qSpeakBtn.classList.toggle("highlight", q.kind === "ipa_en");
      this.qSpeakBtn.disabled = false;
      this.optionBtns.forEach((btn, idx) => {
        const opt = q.options[idx];
        btn.disabled = false;
        btn.classList.remove("correct", "wrong", "dimmed");
        const textSpan = btn.querySelector(".opt-text");
        textSpan.innerHTML = opt ? `<span class="opt-main">${opt.label}</span>` : "";
      });
    }
    showAnswerFeedback(q, chosenIdx, isCorrect, correctCount) {
      this.qCorrectEl.textContent = `\u0110\xFAng: ${correctCount}`;
      this.qIpaRevealEl.textContent = `${q.targetWord}  ${q.targetIpa}  \u2022  ${q.targetMeaning}`;
      this.qIpaRevealEl.classList.add("visible");
      this.optionBtns.forEach((btn, idx) => {
        btn.disabled = true;
        const opt = q.options[idx];
        if (idx === q.correctIndex) {
          btn.classList.add("correct");
          if (opt?.ipa) {
            btn.querySelector(".opt-text").innerHTML = `<span class="opt-main">${opt.label}</span><span class="opt-ipa">${opt.ipa}</span>`;
          }
        } else if (idx === chosenIdx && !isCorrect) {
          btn.classList.add("wrong");
        } else {
          btn.classList.add("dimmed");
        }
      });
    }
    updateHp(playerHp, playerMaxHp, botHp, botMaxHp) {
      const pPct = Math.max(0, Math.min(100, playerHp / playerMaxHp * 100));
      const bPct = Math.max(0, Math.min(100, botHp / botMaxHp * 100));
      this.playerHpFill.style.width = `${pPct}%`;
      this.playerHpText.textContent = `${Math.max(0, Math.ceil(playerHp))}/${playerMaxHp}`;
      this.botHpFill.style.width = `${bPct}%`;
      this.botHpText.textContent = `${Math.max(0, Math.ceil(botHp))}/${botMaxHp}`;
    }
    updateUltimate(charge) {
      const clamped = Math.max(0, Math.min(100, Math.round(charge)));
      this.ultFillEl.style.width = `${clamped}%`;
      this.ultTextEl.textContent = clamped >= 100 ? "\u0110\u1EA6Y!" : `${clamped}%`;
      this.ultTrackEl.classList.toggle("ready", clamped >= 80);
    }
    updateTimer(ms) {
      this.timerEl.textContent = formatTime(ms);
    }
    updateCombo(combo) {
      if (combo < 2) {
        this.comboBadgeEl.classList.add("hidden");
        return;
      }
      this.comboBadgeEl.classList.remove("hidden");
      const tier = combo >= 10 ? "tier-15" : combo >= 5 ? "tier-10" : combo >= 3 ? "tier-5" : "tier-2";
      this.comboBadgeEl.className = `combo-badge ${tier}`;
      this.comboBadgeEl.textContent = `${combo}x COMBO!`;
    }
    showResult(result) {
      this.resultEl.classList.remove("hidden");
      const isWin = result.outcome === "VICTORY";
      const outcomeColor = isWin ? result.isBoss ? "#f59e0b" : "#22c55e" : "#ef4444";
      const bannerTitle = isWin ? result.isBoss ? `H\u1EA0 G\u1EE4C BOSS \u1EA2I ${result.stage}!` : `TH\u1EAENG \u1EA2I ${result.stage}!` : `TH\u1EA4T B\u1EA0I T\u1EA0I \u1EA2I ${result.stage}`;
      const outcomeVi = isWin ? result.healAmount > 0 ? `\u{1F49A} H\u1ED3i +${result.healAmount} HP chu\u1EA9n b\u1ECB sang \u1EA2i ${result.stage + 1}!` : `S\u1EB5n s\xE0ng chinh ph\u1EE5c \u1EA2i ${result.stage + 1}!` : "\u0110\u1EEBng n\u1EA3n ch\xED \u2014 H\xE3y th\u1EED l\u1EA1i ngay!";
      const starsHtml = [1, 2, 3].map((n) => `<span class="star-icon ${n <= result.stars ? "lit" : ""}">\u2605</span>`).join("");
      const levelUpHtml = result.leveledUp ? `<div class="levelup-banner">\u{1F389} L\xCAN C\u1EA4P Lv.${result.newHeroLevel}! (+5 M\xE1u t\u1ED1i \u0111a)${result.unlockedWeaponGlow > 0 ? ` \u2022 \u2728 M\u1EDF kh\xF3a H\xE0o quang V\u0169 kh\xED B\u1EADc ${result.unlockedWeaponGlow}!` : ""}</div>` : "";
      const primaryActionHtml = isWin ? `<button type="button" class="action-btn primary next-stage-btn" id="btn-next-stage">\u2694\uFE0F \u1EA2i ti\u1EBFp theo (\u1EA2i ${result.stage + 1})</button>` : `<button type="button" class="action-btn primary" id="btn-retry-stage">\u{1F504} \u0110\xE1nh l\u1EA1i \u1EA2i ${result.stage}</button>`;
      this.resultEl.innerHTML = `
      <div class="clay-card result-card">
        <div class="result-banner" style="background:${outcomeColor}">${bannerTitle}</div>
        <div class="result-sub">${outcomeVi}</div>
        <div class="stars-row">${starsHtml}</div>
        ${levelUpHtml}

        <div class="reward-strip">
          <span class="reward-pill exp-pill">\u2B50 +${result.expGained} EXP</span>
          <span class="reward-pill coin-pill">\u{1FA99} +${result.coinsGained} Xu</span>
          <span class="reward-pill pts-pill">\u{1F3C6} +${result.bonusPoints} \u0110i\u1EC3m</span>
        </div>

        <div class="result-stats">
          <div class="r-stat">
            <span class="r-val">${result.correctCount}/${result.totalAnswered}</span>
            <span class="r-lbl">C\xE2u tr\u1EA3 l\u1EDDi \u0111\xFAng</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${formatTime(result.elapsedMs)}</span>
            <span class="r-lbl">Th\u1EDDi gian ${result.isNewFastest ? "\u{1F525} K\u1EF7 l\u1EE5c!" : ""}</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${result.maxCombo}x</span>
            <span class="r-lbl">Chu\u1ED7i Combo cao nh\u1EA5t</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${result.playerHp}/${result.playerMaxHp}</span>
            <span class="r-lbl">M\xE1u c\xF2n l\u1EA1i</span>
          </div>
        </div>

        <div class="result-actions">
          ${primaryActionHtml}
          <div class="result-secondary-row">
            <button type="button" class="action-btn secondary" id="btn-review" ${result.missed.length === 0 ? "disabled" : ""}>
              \u{1F4D6} \xD4n c\xE2u sai (${result.missed.length})
            </button>
            <button type="button" class="action-btn neutral" id="btn-lobby">\u{1F3E0} V\u1EC1 s\u1EA3nh</button>
          </div>
        </div>
      </div>
    `;
      this.resultEl.querySelector("#btn-next-stage")?.addEventListener("click", () => {
        this.cb.onNextStage();
      });
      this.resultEl.querySelector("#btn-retry-stage")?.addEventListener("click", () => {
        this.cb.onRetryStage();
      });
      this.resultEl.querySelector("#btn-review")?.addEventListener("click", () => {
        if (result.missed.length > 0) this.showReviewModal(result);
      });
      this.resultEl.querySelector("#btn-lobby")?.addEventListener("click", () => {
        this.cb.onExitToLobby();
      });
    }
    showReviewModal(result) {
      this.reviewModalEl.classList.remove("hidden");
      const itemsHtml = result.missed.map(
        (m, i) => `
      <div class="review-item">
        <div class="review-main">
          <div class="review-word">${i + 1}. <strong>${m.word}</strong> <span class="review-ipa">${m.ipa}</span></div>
          <div class="review-meaning">Ngh\u0129a \u0111\xFAng: <strong>${m.meaning}</strong></div>
          <div class="review-chosen">B\u1EA1n ch\u1ECDn: <span class="bad-txt">${m.chosenLabel}</span> (${m.kindLabel})</div>
        </div>
        <button type="button" class="speak-btn small" data-speak="${m.word}" title="Nghe ph\xE1t \xE2m">\u{1F50A}</button>
      </div>
    `
      ).join("");
      this.reviewModalEl.innerHTML = `
      <div class="clay-card review-card">
        <div class="review-header">
          <h3>\u{1F4D6} T\u1EEB v\u1EF1ng c\u1EA7n \xF4n l\u1EA1i (${result.missed.length})</h3>
          <button type="button" class="icon-btn" id="close-review">\u2715</button>
        </div>
        <div class="review-list">${itemsHtml}</div>
      </div>
    `;
      this.reviewModalEl.querySelector("#close-review")?.addEventListener("click", () => {
        this.reviewModalEl.classList.add("hidden");
      });
      this.reviewModalEl.querySelectorAll("[data-speak]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.speak) this.cb.onSpeakWord(btn.dataset.speak);
        });
      });
    }
  };

  // ../../../../../../Downloads/đau-truong-tu-vung-1b5c18f0-df1a-4f19-a385-243cb81b09da (1)/src/main.ts
  var STAGE_ENEMY_ROTATION = [
    "goblin",
    "skeleton",
    "darkmage",
    "rogue",
    "mage",
    "paladin",
    "knight"
  ];
  var BOSS_ENEMY_ROTATION = ["golem", "darkmage", "goblin", "paladin"];
  var VocabArenaApp = class {
    constructor() {
      __publicField(this, "phaserGame");
      __publicField(this, "scene");
      __publicField(this, "ui");
      __publicField(this, "deckManager", new QuizDeckManager());
      __publicField(this, "stats", { ...DEFAULT_STATS });
      __publicField(this, "screen", "title");
      __publicField(this, "lastOutcome", "VICTORY");
      // Lobby selections
      __publicField(this, "level", "A1");
      __publicField(this, "difficulty", "medium");
      __publicField(this, "playerClass", "knight");
      __publicField(this, "botClass", "goblin");
      // Stage / Tower progression state
      __publicField(this, "stage", 1);
      __publicField(this, "isBoss", false);
      __publicField(this, "playerMaxHp", 120);
      __publicField(this, "botMaxHp", 220);
      __publicField(this, "playerHp", 120);
      __publicField(this, "botHp", 220);
      __publicField(this, "ultimateCharge", 0);
      // 0..100, fills every 4-5 correct answers
      // Active stage state
      __publicField(this, "deck", []);
      __publicField(this, "qIndex", 0);
      __publicField(this, "correctCount", 0);
      __publicField(this, "totalAnswered", 0);
      __publicField(this, "combo", 0);
      __publicField(this, "maxCombo", 0);
      __publicField(this, "matchElapsedMs", 0);
      __publicField(this, "questionElapsedMs", 0);
      __publicField(this, "botTimerMs", 0);
      __publicField(this, "botIntervalMs", 4800);
      __publicField(this, "botDamage", 10);
      __publicField(this, "countdownActive", false);
      __publicField(this, "countdownRemainingMs", 0);
      __publicField(this, "lastCountdownInt", 4);
      __publicField(this, "answerLockMs", 0);
      __publicField(this, "missed", []);
      __publicField(this, "lastTickTime", 0);
      __publicField(this, "paused", false);
      const uiRoot = document.getElementById("ui-root");
      this.ui = new GameUI(uiRoot, {
        onSelectLevel: (lv) => {
          audio.unlock();
          audio.playSfx("click");
          this.level = lv;
          this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
          this.syncWindowHandle();
        },
        onSelectDifficulty: (d) => {
          audio.unlock();
          audio.playSfx("click");
          this.difficulty = d;
          this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
          this.syncWindowHandle();
        },
        onSelectClass: (cls) => {
          audio.unlock();
          audio.playSfx("click");
          this.playerClass = cls;
          this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
          if (this.scene) {
            this.scene.setFighters(
              this.playerClass,
              this.botClass,
              false,
              getWeaponGlowTier(this.stats.heroLevel)
            );
          }
          this.syncWindowHandle();
        },
        onStartMatch: () => this.startNewRun(),
        onNextStage: () => this.startNextStage(),
        onRetryStage: () => this.retryCurrentStage(),
        onSelectAnswer: (idx) => this.handleAnswer(idx),
        onSpeakPrompt: () => {
          audio.unlock();
          const q = this.deck[this.qIndex];
          if (q) audio.speakWord(q.targetWord, 0.96);
        },
        onToggleMute: () => {
          audio.unlock();
          const next = !audio.isMuted();
          audio.setMuted(next);
          this.stats.muted = next;
          this.ui.setMutedIcon(next);
          savePlayerStats(this.stats).catch(() => {
          });
        },
        onExitToLobby: () => this.returnToLobby(),
        onSpeakWord: (word) => {
          audio.unlock();
          audio.speakWord(word, 0.95);
        }
      });
      const battleScene = new BattleScene();
      this.scene = battleScene;
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#d9b882",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        callbacks: {
          postBoot: (game) => {
            if (game.canvas) {
              game.canvas.style.touchAction = "none";
              game.canvas.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
              });
            }
          }
        },
        scene: [battleScene]
      });
      this.bindKeyboard();
      this.exposeWindowHandle();
      loadPlayerStats().then((loaded) => {
        this.stats = loaded;
        audio.setMuted(loaded.muted);
        this.ui.setMutedIcon(loaded.muted);
        this.ui.updateStats(this.stats);
        if (this.scene) {
          this.scene.setWeaponGlowTier(getWeaponGlowTier(this.stats.heroLevel));
        }
        this.syncWindowHandle();
      });
      registerAutoSave(() => this.stats);
      this.lastTickTime = performance.now();
      const tick = (now) => {
        const dtMs = Math.min(50, Math.max(0, now - this.lastTickTime));
        this.lastTickTime = now;
        if (!this.paused) {
          this.stepSimulation(dtMs);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewRun();
          return;
        }
        if (this.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          if (this.lastOutcome === "VICTORY") {
            this.startNextStage();
          } else {
            this.retryCurrentStage();
          }
          return;
        }
        if (this.screen !== "playing" || this.countdownActive) return;
        if (e.key >= "1" && e.key <= "4" && this.answerLockMs <= 0) {
          e.preventDefault();
          this.handleAnswer(Number(e.key) - 1);
        }
      });
    }
    exposeWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.stats.totalScore,
          playerHp: this.playerHp,
          playerMaxHp: this.playerMaxHp,
          botHp: this.botHp,
          botMaxHp: this.botMaxHp,
          combo: this.combo,
          stage: this.stage,
          isBoss: this.isBoss,
          ultimateCharge: this.ultimateCharge,
          heroLevel: this.stats.heroLevel,
          coins: this.stats.coins,
          questionIndex: this.qIndex,
          correctCount: this.correctCount,
          level: this.level,
          difficulty: this.difficulty,
          playerClass: this.playerClass,
          botClass: this.botClass,
          finisherActive: false
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 1e3 / 16));
          const stepMs = seconds * 1e3 / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(stepMs);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTickTime = performance.now();
        },
        startMatch: () => this.startNewRun(),
        nextStage: () => this.startNextStage(),
        answerOption: (idx) => this.handleAnswer(idx)
      };
    }
    syncWindowHandle() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.score = this.stats.totalScore;
      window.game.state.playerHp = Math.ceil(this.playerHp);
      window.game.state.playerMaxHp = this.playerMaxHp;
      window.game.state.botHp = Math.ceil(this.botHp);
      window.game.state.botMaxHp = this.botMaxHp;
      window.game.state.combo = this.combo;
      window.game.state.stage = this.stage;
      window.game.state.isBoss = this.isBoss;
      window.game.state.ultimateCharge = Math.round(this.ultimateCharge);
      window.game.state.heroLevel = this.stats.heroLevel;
      window.game.state.coins = this.stats.coins;
      window.game.state.questionIndex = this.qIndex;
      window.game.state.correctCount = this.correctCount;
      window.game.state.level = this.level;
      window.game.state.difficulty = this.difficulty;
      window.game.state.playerClass = this.playerClass;
      window.game.state.botClass = this.botClass;
      window.game.state.finisherActive = false;
    }
    computePlayerMaxHp() {
      return 120 + Math.min(60, (this.stats.heroLevel - 1) * 6);
    }
    pickEnemyForStage(stage, isBoss) {
      if (isBoss) {
        const bossIdx = Math.floor(stage / 3) - 1;
        const bossList = BOSS_ENEMY_ROTATION.filter((id) => id !== this.playerClass);
        return bossList[bossIdx % bossList.length] || "golem";
      }
      const nonBossIdx = stage - 1 - Math.floor((stage - 1) / 3);
      const pool = STAGE_ENEMY_ROTATION.filter((id) => id !== this.playerClass);
      return pool[nonBossIdx % pool.length] || "goblin";
    }
    startNewRun() {
      this.stage = 1;
      this.playerMaxHp = this.computePlayerMaxHp();
      this.playerHp = this.playerMaxHp;
      this.ultimateCharge = 0;
      this.startStage(false);
    }
    startNextStage() {
      this.stage += 1;
      this.playerMaxHp = this.computePlayerMaxHp();
      const heal = Math.round(this.playerMaxHp * 0.4);
      this.playerHp = Math.min(this.playerMaxHp, Math.max(1, this.playerHp) + heal);
      this.startStage(true);
    }
    retryCurrentStage() {
      this.playerMaxHp = this.computePlayerMaxHp();
      this.playerHp = this.playerMaxHp;
      this.ultimateCharge = 0;
      this.startStage(false);
    }
    startStage(preserveComboAndUlt) {
      audio.unlock();
      audio.playSfx("click");
      audio.startBgm();
      this.isBoss = this.stage % 3 === 0;
      this.botClass = this.pickEnemyForStage(this.stage, this.isBoss);
      const diffCfg = DIFFICULTIES.find((d) => d.id === this.difficulty) || DIFFICULTIES[1];
      const stageSpeedFactor = Math.max(0.74, 1 - (this.stage - 1) * 0.03);
      this.botIntervalMs = Math.round(diffCfg.intervalMs * stageSpeedFactor);
      this.botDamage = Math.round(diffCfg.damage * (this.isBoss ? 1.25 : 1 + (this.stage - 1) * 0.05));
      this.botMaxHp = this.isBoss ? 380 + Math.floor(this.stage / 3 - 1) * 80 : 220 + (this.stage - 1) * 35;
      this.botHp = this.botMaxHp;
      this.deck = [this.deckManager.drawQuestion(this.level, 1)];
      this.qIndex = 0;
      this.correctCount = 0;
      this.totalAnswered = 0;
      if (!preserveComboAndUlt) {
        this.combo = 0;
        this.ultimateCharge = 0;
      }
      this.maxCombo = this.combo;
      this.matchElapsedMs = 0;
      this.questionElapsedMs = 0;
      this.botTimerMs = 0;
      this.answerLockMs = 0;
      this.missed = [];
      this.screen = "playing";
      this.countdownActive = true;
      this.countdownRemainingMs = 1800;
      this.lastCountdownInt = 4;
      audio.setBattleIntensity(this.isBoss, this.combo);
      this.scene.setLobbyDemo(false);
      this.scene.setFighters(
        this.playerClass,
        this.botClass,
        this.isBoss,
        getWeaponGlowTier(this.stats.heroLevel)
      );
      this.scene.setPlayerCombo(this.combo);
      this.ui.showBattle(
        this.playerClass,
        this.botClass,
        this.stage,
        this.isBoss,
        this.level,
        this.stats.heroLevel,
        this.stats.coins
      );
      this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
      this.ui.updateUltimate(this.ultimateCharge);
      this.ui.updateCombo(this.combo);
      this.ui.updateTimer(0);
      this.ui.renderQuestion(this.deck[0], 0);
      this.syncWindowHandle();
    }
    returnToLobby() {
      audio.unlock();
      audio.playSfx("click");
      audio.stopBgm();
      this.screen = "title";
      this.countdownActive = false;
      this.scene.setLobbyDemo(true);
      this.scene.setFighters(
        this.playerClass,
        this.botClass,
        false,
        getWeaponGlowTier(this.stats.heroLevel)
      );
      this.scene.setPlayerCombo(0);
      this.ui.showLobby();
      this.ui.updateStats(this.stats);
      this.syncWindowHandle();
    }
    stepSimulation(dtMs) {
      if (this.screen !== "playing") return;
      if (this.countdownActive) {
        this.countdownRemainingMs -= dtMs;
        const num = Math.ceil(this.countdownRemainingMs / 600);
        if (num !== this.lastCountdownInt && num >= 1) {
          this.lastCountdownInt = num;
          this.ui.showCountdown(String(num));
          audio.playSfx("count");
        }
        if (this.countdownRemainingMs <= 0) {
          this.countdownActive = false;
          this.ui.showCountdown(this.isBoss ? "BOSS \u0110\u1EA4U!" : "\u0110\u1EA4U!");
          audio.playSfx("go");
          setTimeout(() => this.ui.showCountdown(null), 450);
          const firstQ = this.deck[0];
          if (firstQ?.kind === "ipa_en") {
            audio.speakWord(firstQ.targetWord, 0.96);
          }
        }
        return;
      }
      this.matchElapsedMs += dtMs;
      this.questionElapsedMs += dtMs;
      this.ui.updateTimer(this.matchElapsedMs);
      if (this.answerLockMs > 0) {
        this.answerLockMs -= dtMs;
        if (this.answerLockMs <= 0) {
          this.advanceQuestion();
        }
      }
      this.botTimerMs += dtMs;
      this.scene.setBotCharge(this.botTimerMs / this.botIntervalMs);
      if (this.botTimerMs >= this.botIntervalMs) {
        this.botTimerMs = 0;
        this.executeBotAttack(false);
      }
    }
    handleAnswer(chosenIdx) {
      if (this.screen !== "playing" || this.countdownActive || this.answerLockMs > 0) return;
      audio.unlock();
      const q = this.deck[this.qIndex];
      if (!q || chosenIdx < 0 || chosenIdx >= q.options.length) return;
      this.totalAnswered += 1;
      const isCorrect = chosenIdx === q.correctIndex;
      const speedSec = this.questionElapsedMs / 1e3;
      if (isCorrect) {
        this.correctCount += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const isFast = speedSec < 2.2;
        const ultGain = isFast ? 28 : 22;
        this.ultimateCharge = Math.min(100, this.ultimateCharge + ultGain);
        const ultReady = this.ultimateCharge >= 100;
        const comboUlt = this.combo >= 5 && this.combo % 5 === 0;
        const lowHpFinish = this.botHp <= this.botMaxHp * 0.24 && (isFast || this.combo >= 3);
        let skillTier = 1;
        if (ultReady || comboUlt || lowHpFinish) {
          skillTier = 3;
          if (ultReady) {
            this.ultimateCharge = 0;
          }
        } else if (this.combo >= 3 || this.combo >= 2 && isFast) {
          skillTier = 2;
        }
        const speedBonus = speedSec < 1.6 ? 6 : speedSec < 2.4 ? 4 : speedSec < 3.6 ? 2 : 0;
        const comboBonus = Math.min(12, Math.floor(this.combo / 2) * 2);
        const tierBonus = skillTier === 3 ? 18 : skillTier === 2 ? 6 : 0;
        const isCrit = isFast || skillTier === 3;
        const damage = 14 + speedBonus + comboBonus + tierBonus;
        const heroInfo = HERO_CLASSES.find((c) => c.id === this.playerClass) || HERO_CLASSES[0];
        let callout;
        if (lowHpFinish && this.botHp - damage <= 0) callout = "\u0110\xD2N K\u1EBET LI\u1EC4U!";
        else if (skillTier === 3) callout = heroInfo.ultName;
        else if (skillTier === 2) callout = isCrit ? "LI\xCAN HO\xC0N CH\xCD M\u1EA0NG!" : "LI\xCAN HO\xC0N!";
        else if (isCrit) callout = "CH\xCD M\u1EA0NG!";
        const isClash = skillTier < 3 && this.botHp - damage > 0 && this.combo >= 2 && Math.random() < 0.2;
        this.botHp = Math.max(0, this.botHp - damage);
        this.botTimerMs = Math.max(0, this.botTimerMs - (skillTier === 3 ? 2100 : skillTier === 2 ? 1200 : 800));
        audio.playSfx("correct");
        audio.playSfx(heroInfo.sfxKind);
        if (skillTier === 3) {
          audio.playSfx("ultimate");
          audio.playSfx("crit");
        } else if (isCrit) {
          audio.playSfx("crit");
        } else {
          audio.playSfx("hit");
        }
        audio.setBattleIntensity(this.isBoss, this.combo);
        this.scene.setPlayerCombo(this.combo);
        this.scene.playAttack({
          attackerSide: "player",
          damage,
          skillTier,
          isCrit,
          callout: isClash ? void 0 : callout,
          isClash
        });
        this.ui.updateCombo(this.combo);
        this.ui.updateUltimate(this.ultimateCharge);
        this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
        this.ui.showAnswerFeedback(q, chosenIdx, true, this.correctCount);
        audio.speakWord(q.targetWord, 1.08);
        if (this.botHp <= 0) {
          this.finishStage("VICTORY");
          return;
        }
        this.answerLockMs = 200;
      } else {
        this.combo = 0;
        audio.setBattleIntensity(this.isBoss, 0);
        this.scene.setPlayerCombo(0);
        this.missed.push({
          word: q.targetWord,
          ipa: q.targetIpa,
          meaning: q.targetMeaning,
          chosenLabel: q.options[chosenIdx]?.label ?? "",
          correctLabel: q.options[q.correctIndex]?.label ?? "",
          kindLabel: q.kindLabel
        });
        audio.playSfx("wrong");
        this.ui.updateCombo(0);
        this.ui.showAnswerFeedback(q, chosenIdx, false, this.correctCount);
        audio.speakWord(q.targetWord, 1);
        this.executeBotAttack(true);
        if (this.playerHp <= 0) return;
        this.answerLockMs = 260;
      }
      this.syncWindowHandle();
    }
    executeBotAttack(isCounter) {
      if (this.screen !== "playing" || this.botHp <= 0) return;
      const parryChance = isCounter ? 0.14 : this.combo >= 3 ? 0.34 : 0.22;
      const parried = Math.random() < parryChance;
      const dmg = parried ? 0 : Math.round(this.botDamage * (isCounter ? 1.15 : 1));
      const botInfo = getFighterInfo(this.botClass);
      if (!parried) {
        this.playerHp = Math.max(0, this.playerHp - dmg);
        audio.playSfx(botInfo.sfxKind);
        audio.playSfx("hit");
      } else {
        audio.playSfx("clang");
      }
      const callout = parried ? "PARRY!" : isCounter ? "PH\u1EA2N C\xD4NG!" : this.isBoss && Math.random() < 0.45 ? botInfo.ultName : void 0;
      this.scene.playAttack({
        attackerSide: "bot",
        damage: dmg,
        skillTier: this.isBoss ? 2 : isCounter ? 2 : 1,
        isCrit: false,
        callout,
        isParried: parried
      });
      this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
      this.syncWindowHandle();
      if (this.playerHp <= 0) {
        this.finishStage("DEFEAT");
      }
    }
    advanceQuestion() {
      if (this.screen !== "playing") return;
      this.qIndex += 1;
      this.questionElapsedMs = 0;
      if (this.qIndex >= this.deck.length) {
        const next = this.deckManager.drawQuestion(this.level, this.deck.length + 1);
        this.deck.push(next);
      }
      const nextQ = this.deck[this.qIndex];
      this.ui.renderQuestion(nextQ, this.correctCount);
      if (nextQ.kind === "ipa_en") {
        audio.speakWord(nextQ.targetWord, 0.96);
      }
      this.syncWindowHandle();
    }
    finishStage(outcome) {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.lastOutcome = outcome;
      this.scene.setBotCharge(0);
      audio.playSfx("ko");
      this.scene.playKo(outcome === "VICTORY" ? "bot" : "player");
      if (outcome === "VICTORY") {
        setTimeout(() => audio.playSfx("victory"), 520);
      }
      const acc = this.totalAnswered > 0 ? this.correctCount / this.totalAnswered : 0;
      const hpRatio = this.playerHp / this.playerMaxHp;
      let stars = 0;
      if (outcome === "VICTORY") {
        stars = 1;
        if (acc >= 0.7 || hpRatio >= 0.5) stars = 2;
        if (acc >= 0.85 && hpRatio >= 0.65) stars = 3;
      }
      const diffCfg = DIFFICULTIES.find((d) => d.id === this.difficulty) || DIFFICULTIES[1];
      const bossMult = this.isBoss ? 2 : 1;
      const basePts = this.correctCount * 20 + Math.round(this.playerHp * 1.5) + this.maxCombo * 12;
      const winBonus = outcome === "VICTORY" ? 150 + this.stage * 25 : 0;
      const bonusPoints = Math.round((basePts + winBonus) * diffCfg.scoreMult * bossMult);
      const expGained = outcome === "VICTORY" ? Math.round((45 + this.stage * 10 + this.correctCount * 4) * bossMult) : Math.max(10, this.correctCount * 3);
      const coinsGained = outcome === "VICTORY" ? Math.round((25 + this.stage * 8 + this.maxCombo * 2) * bossMult) : Math.max(5, this.correctCount * 2);
      const prevGlowTier = getWeaponGlowTier(this.stats.heroLevel);
      let leveledUp = false;
      this.stats.exp += expGained;
      this.stats.coins += coinsGained;
      while (this.stats.exp >= getExpForNextLevel(this.stats.heroLevel)) {
        this.stats.exp -= getExpForNextLevel(this.stats.heroLevel);
        this.stats.heroLevel += 1;
        leveledUp = true;
      }
      const newGlowTier = getWeaponGlowTier(this.stats.heroLevel);
      const unlockedWeaponGlow = newGlowTier > prevGlowTier ? newGlowTier : 0;
      let isNewFastest = false;
      this.stats.totalScore += bonusPoints;
      if (outcome === "VICTORY") {
        this.stats.wins += 1;
        this.stats.currentStreak += 1;
        this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.currentStreak);
        this.stats.highestStage = Math.max(this.stats.highestStage, this.stage + 1);
        if (this.stats.fastestWinMs === null || this.matchElapsedMs < this.stats.fastestWinMs) {
          this.stats.fastestWinMs = Math.round(this.matchElapsedMs);
          isNewFastest = true;
        }
      } else {
        this.stats.losses += 1;
        this.stats.currentStreak = 0;
      }
      savePlayerStats(this.stats).catch(() => {
      });
      const nextMaxHp = this.computePlayerMaxHp();
      const healAmount = outcome === "VICTORY" ? Math.min(nextMaxHp - Math.ceil(this.playerHp), Math.round(nextMaxHp * 0.4)) : 0;
      const result = {
        outcome,
        stage: this.stage,
        isBoss: this.isBoss,
        stars,
        correctCount: this.correctCount,
        totalAnswered: this.totalAnswered,
        elapsedMs: this.matchElapsedMs,
        bonusPoints,
        expGained,
        coinsGained,
        leveledUp,
        newHeroLevel: this.stats.heroLevel,
        unlockedWeaponGlow,
        healAmount: Math.max(0, healAmount),
        playerHp: Math.ceil(this.playerHp),
        playerMaxHp: this.playerMaxHp,
        botHp: Math.ceil(this.botHp),
        botMaxHp: this.botMaxHp,
        maxCombo: this.maxCombo,
        missed: [...this.missed],
        isNewFastest
      };
      this.syncWindowHandle();
      setTimeout(() => {
        if (this.screen === "gameover") {
          this.ui.showResult(result);
        }
      }, 1450);
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new VocabArenaApp();
  });
})();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
