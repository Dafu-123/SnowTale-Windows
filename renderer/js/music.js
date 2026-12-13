// Christmas music-box player (owned by the always-alive overlay window).
'use strict';

(function () {
  const ST = window.ST;

  const BUILTIN = [
    { file: 'We Wish You.mp3', title: 'We Wish You a Merry Christmas', subtitle: 'Kevin MacLeod · CC BY 4.0' },
    { file: 'Jingle Bells.mp3', title: 'Jingle Bells', subtitle: 'Kevin MacLeod · CC BY 4.0' },
    { file: 'Deck the Halls B.mp3', title: 'Deck the Halls', subtitle: 'Kevin MacLeod · CC BY 4.0' },
    { file: 'Silent Night.mp3', title: 'Silent Night', subtitle: 'Kevin MacLeod · CC BY 4.0' },
    { file: 'Dance Of The Sugar Plum Fairies.mp3', title: 'Dance of the Sugar Plum Fairies', subtitle: 'Kevin MacLeod · CC BY 4.0' }
  ];

  const CREDITS = '内置圣诞配乐由 Kevin MacLeod (incompetech.com) 创作，' +
    '基于 Creative Commons: By Attribution 4.0 (CC BY 4.0) 许可免费使用。\n' +
    '曲目：We Wish You a Merry Christmas / Jingle Bells / Deck the Halls B / Silent Night / Dance of the Sugar Plum Fairies。';

  function pathToUrl(p) {
    if (!p) return '';
    if (/^[a-zA-Z]:[\\/]/.test(p)) {
      const s = p.replace(/\\/g, '/');
      return 'file:///' + s.replace(/^([a-zA-Z]):\//, '$1:/');
    }
    if (/^file:/.test(p)) return p;
    return p;
  }

  function titleFromPath(p) {
    const name = String(p).replace(/\\/g, '/').split('/').pop() || '曲目';
    return name.replace(/\.[^.]+$/, '');
  }

  class MusicPlayer {
    constructor() {
      this.audio = new Audio();
      this.audio.preload = 'none';
      this.audio.volume = ST.CFG.volume;
      this.audio.addEventListener('ended', () => this.nextTrack());
      this.tracks = [];
      this.index = 0;
      this.isPlaying = false;
      this.isShuffle = !!ST.CFG.shuffle;
      this._buildTracks();
      this._bindCommands();
    }

    _buildTracks() {
      this.tracks = BUILTIN.map((b) => ({ title: b.title, subtitle: b.subtitle, url: 'assets/music/' + encodeURIComponent(b.file) }));
      for (const p of ST.CFG.localTracks || []) {
        this.tracks.push({ title: titleFromPath(p), subtitle: '本地曲目', url: pathToUrl(p) });
      }
      this.index = Math.max(0, Math.min(this.index, this.tracks.length - 1));
    }

    _bindCommands() {
      window.api.onMusicCommand((cmd, payload) => {
        switch (cmd) {
          case 'play': this.play(); break;
          case 'pause': this.pause(); break;
          case 'togglePlay': this.togglePlay(); break;
          case 'next': this.nextTrack(); break;
          case 'prev': this.prevTrack(); break;
          case 'playTrack': this.playTrack(Number(payload)); break;
          case 'setVolume': this.setVolume(Number(payload)); break;
          case 'toggleShuffle': this.toggleShuffle(); break;
          case 'requestState': this.emit(); break;
        }
      });
    }

    _load() {
      if (!this.tracks.length) return;
      const t = this.tracks[this.index];
      this.audio.src = t.url;
      this.audio.load();
      if (this.isPlaying) this.audio.play().catch(() => {});
    }

    play() {
      if (!this.tracks.length) return;
      this.isPlaying = true;
      this.audio.play().catch(() => {});
      this.emit();
    }
    pause() {
      this.isPlaying = false;
      this.audio.pause();
      this.emit();
    }
    togglePlay() { this.isPlaying ? this.pause() : this.play(); }

    playTrack(i) {
      if (i < 0 || i >= this.tracks.length) return;
      this.index = i;
      this._load();
      if (this.isPlaying) this.audio.play().catch(() => {});
      this.emit();
    }
    nextTrack() {
      if (!this.tracks.length) return;
      this.index = this.isShuffle
        ? Math.floor(Math.random() * this.tracks.length)
        : (this.index + 1) % this.tracks.length;
      this._load();
      if (this.isPlaying) this.audio.play().catch(() => {});
      this.emit();
    }
    prevTrack() {
      if (!this.tracks.length) return;
      this.index = (this.index - 1 + this.tracks.length) % this.tracks.length;
      this._load();
      if (this.isPlaying) this.audio.play().catch(() => {});
      this.emit();
    }
    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      this.audio.volume = this.volume;
      window.api.setConfig({ volume: this.volume });
      this.emit();
    }
    toggleShuffle() {
      this.isShuffle = !this.isShuffle;
      window.api.setConfig({ shuffle: this.isShuffle });
      this.emit();
    }

    // Called when local tracks are added via config change.
    onConfigApplied() {
      const idx = this.index;
      const wasPlaying = this.isPlaying;
      this._buildTracks();
      this.index = Math.min(idx, this.tracks.length - 1);
      if (wasPlaying && this.audio.paused) this.audio.play().catch(() => {});
      this.emit();
    }

    emit() {
      window.api.emitMusicState({
        tracks: this.tracks.map((t, i) => ({ title: t.title, subtitle: t.subtitle, index: i })),
        currentIndex: this.index,
        isPlaying: this.isPlaying,
        isShuffle: this.isShuffle,
        volume: this.volume
      });
    }
  }

  ST.MusicPlayer = MusicPlayer;
  ST.MusicCredits = CREDITS;
})();
