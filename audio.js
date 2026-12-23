// All sound is synthesised, so there are no audio files and nothing to download
const AU={ctx:null,on:true,mus:true,
  init(){if(this.ctx){if(this.ctx.state=='suspended')this.ctx.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.connect(c.destination);this.sfx=c.createGain();this.sfx.gain.value=.8;this.sfx.connect(this.out);this.mg=c.createGain();this.mg.gain.value=.26;this.mg.connect(this.out);const n=this.nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.next=c.currentTime+.1;this.i=0;setInterval(()=>this.seq(),40)},
  noise(t,dur,type,f0,f1,vol,q=1,o){const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(o||this.sfx);s.start(t,Math.random()*.5);s.stop(t+dur)},
  tone(t,dur,type,f0,f1,vol,o){const c=this.ctx,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(g).connect(o||this.sfx);s.start(t);s.stop(t+dur)},
  play(n,p=0){const c=this.ctx;if(!c||!this.on||c.state!='running')return;const t=c.currentTime;
    if(n=='swing')this.noise(t,.16,'bandpass',700+p*200,2400,.35,1.4);
    else if(n=='hit'){this.tone(t,.16+p*.12,'sine',190-p*50,42,.9);this.noise(t,.09+p*.07,'lowpass',5200,300,.8);this.noise(t,.03,'highpass',3000,6000,.35)}
    else if(n=='block'){this.tone(t,.12,'square',420,180,.16);this.noise(t,.1,'bandpass',2600,1200,.4,3)}
    else if(n=='jump')this.noise(t,.2,'bandpass',400,1500,.25,2);
    else if(n=='land'){this.tone(t,.1,'sine',110,45,.5);this.noise(t,.1,'lowpass',900,150,.3)}
    else if(n=='dash')this.noise(t,.28,'bandpass',1800,350,.4,1.2);
    else if(n=='charge'){this.tone(t,.95,'sawtooth',70,620,.2);this.tone(t,.95,'sine',140,1240,.22);this.noise(t,.95,'bandpass',300,4200,.35,3)}
    else if(n=='beam'){this.tone(t,1.2,'sawtooth',150,60,.3);this.tone(t,1.2,'square',76,48,.2);this.noise(t,1.25,'lowpass',4200,700,.55)}
    else if(n=='boom'){this.tone(t,.8,'sine',130,24,1);this.noise(t,.75,'lowpass',2600,60,1);this.noise(t,.12,'highpass',2000,5000,.4)}
    else if(n=='shot'){this.tone(t,.16,'triangle',900,260,.3);this.noise(t,.12,'bandpass',2200,900,.2,2)}
    else if(n=='ko'){this.tone(t,1.4,'sine',160,22,1);this.noise(t,1.1,'lowpass',3600,50,.9);this.tone(t+.05,1.2,'sawtooth',220,55,.2)}
    else if(n=='ui'){this.tone(t,.07,'square',520,780,.12)}
    else if(n=='go'){[0,.09,.18].forEach((d,i)=>this.tone(t+d,.24,'sawtooth',[196,262,392][i],[196,262,392][i],.2));this.noise(t+.18,.4,'highpass',4000,9000,.2)}
    else if(n=='win'){[262,330,392,523,659].forEach((f,i)=>this.tone(t+i*.11,.4,'triangle',f,f,.3))}
    else if(n=='full'){this.tone(t,.3,'triangle',660,1320,.25);this.tone(t+.08,.3,'triangle',880,1760,.2)}},
  seq(){const c=this.ctx;if(!this.mus||c.state!='running'){this.next=Math.max(this.next,c.currentTime+.05);return}if(this.next<c.currentTime-.5)this.next=c.currentTime+.05;const st=60/138/4;
    while(this.next<c.currentTime+.18){const t=this.next,i=this.i++,b=i%16,bar=(i>>4)%8,o=this.mg,root=[45,45,41,43,45,45,48,40][bar],F=m=>440*Math.pow(2,(m-69)/12);
      if(b%4==0||b==10)this.tone(t,.16,'sine',150,40,1,o);
      if(b==4||b==12){this.noise(t,.15,'highpass',1500,900,.55,1,o);this.tone(t,.08,'triangle',220,120,.4,o)}
      if(b%2==0)this.noise(t,b%4==2?.09:.035,'highpass',8000,9000,.22,1,o);
      const pat=[0,-1,0,0,-1,0,12,-1,0,-1,0,10,-1,7,0,-1][b];if(pat>=0)this.tone(t,.13,'sawtooth',F(root-12+pat),F(root-12+pat)*.995,.34,o);
      const mel=bar%4<2?[0,,,7,,,10,,12,,,10,,7,,]:[3,,,7,,,15,,14,,12,,,10,,];if(bar>=2&&mel[b]!==undefined){this.tone(t,.17,'square',F(root+24+mel[b]),F(root+24+mel[b]),.09,o)}
      if(b==0&&bar%2==0)for(const n of[12,15,19])this.tone(t,.6,'sawtooth',F(root+n),F(root+n),.07,o);
      this.next+=st}}
};
