// ===============================
// Canvas Setup
// ===============================

const cvs =
  document.getElementById('cvs');

const ctx =
  cvs.getContext('2d');

// Shortcut Selector

const $ =
  id => document.getElementById(id);

// ===============================
// Variables
// ===============================

let ws = 4;
let tf = 12;
let lp = 20;
let sp = 2;

let frames = [];

let sBase = 0;
let rBase = 0;

let sentCount = 0;
let retxCount = 0;
let dropCount = 0;

let running = false;

let timer = null;

let tick = 0;

// ===============================
// Colors
// ===============================

const COLORS = {

  wait:'#475569',

  inflight:'#3b82f6',

  acked:'#10b981',

  lost:'#ef4444',

  retx:'#f59e0b',

};

// ===============================
// Speed Presets
// ===============================

const SPEEDS = [

  null,

  1000,

  600,

  350,

  150

];

// ===============================
// Initialize Frames
// ===============================

function initFrames(){

  frames = [];

  for(let i=0;i<tf;i++){

    frames.push({

      id:i,

      state:'wait',

      retx:0,

      inAir:null,

    });

  }

  sBase = 0;

  rBase = 0;

  sentCount = 0;

  retxCount = 0;

  dropCount = 0;

  tick = 0;

  updateStats();

  clearLog();

  draw();

}

// ===============================
// Logs
// ===============================

function log(msg, cls='info'){

  const d =
    document.createElement('div');

  d.className =
    'log-entry ' + cls;

  d.textContent =
    '[t=' + tick + '] ' + msg;

  const lb =
    $('log');

  lb.appendChild(d);

  lb.scrollTop =
    lb.scrollHeight;

}

function clearLog(){

  $('log').innerHTML = '';

}

// ===============================
// Stats Update
// ===============================

function updateStats(){

  $('s-sent').textContent =
    sentCount;

  $('s-acked').textContent =
    frames.filter(
      f => f.state === 'acked'
    ).length;

  $('s-retx').textContent =
    retxCount;

  $('s-drop').textContent =
    dropCount;

  const total =
    sentCount + retxCount;

  const acked =
    frames.filter(
      f => f.state === 'acked'
    ).length;

  $('s-eff').textContent =

    total > 0

      ? Math.round(
          acked / total * 100
        ) + '%'

      : '—';

  $('badge-ws').textContent =
    ws;

}

// ===============================
// Draw Function
// ===============================

function draw(){

  cvs.width =
    cvs.offsetWidth;

  ctx.clearRect(
    0,
    0,
    cvs.width,
    cvs.height
  );

  // Background Grid

  ctx.strokeStyle =
    'rgba(255,255,255,0.03)';

  for(let i=0;i<cvs.width;i+=50){

    ctx.beginPath();

    ctx.moveTo(i,0);

    ctx.lineTo(i,cvs.height);

    ctx.stroke();

  }

  // ===============================
  // Dynamic Sender Window Highlight
  // ===============================

  const senderWindowX =
    150 + (sBase * 55) - 10;

  const senderWindowWidth =
    ws * 55;

  ctx.fillStyle =
    'rgba(239,68,68,0.22)';

  ctx.strokeStyle =
    'rgba(239,68,68,0.65)';

  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.roundRect(

    senderWindowX,

    95,

    senderWindowWidth,

    60,

    14

  );

  ctx.fill();

  ctx.stroke();

  // ===============================
  // Dynamic Receiver Window Highlight
  // ===============================

  const receiverWindowX =
    150 + (rBase * 55) - 10;

  const receiverWindowWidth =
    ws * 55;

  ctx.fillStyle =
    'rgba(16,185,129,0.18)';

  ctx.strokeStyle =
    'rgba(16,185,129,0.6)';

  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.roundRect(

    receiverWindowX,

    515,

    receiverWindowWidth,

    60,

    14

  );

  ctx.fill();

  ctx.stroke();

  // Labels

  ctx.fillStyle =
    '#ffffff';

  ctx.font =
    '28px Poppins';

  ctx.fillText(
    'Sender Window',
    120,
    55
  );

  ctx.fillText(
    'Receiver Window',
    120,
    475
  );

  // Window Labels

  ctx.font =
    '18px Poppins';

  ctx.fillStyle =
    '#94a3b8';

  ctx.fillText(
    '[' + sBase + ' - ' + (sBase + ws - 1) + ']',
    760,
    55
  );

  ctx.fillText(
    '[' + rBase + ' - ' + (rBase + ws - 1) + ']',
    760,
    475
  );

  // ===============================
  // Draw Frame Boxes
  // ===============================

  for(let i=0;i<tf;i++){

    const x =
      150 + (i * 55);

    const topY = 105;

    const bottomY = 525;

    const f =
      frames[i];

    ctx.shadowBlur = 0;

    // Sender Side

    if(f.state === 'acked'){

      ctx.fillStyle =
        COLORS.acked;

      ctx.shadowColor =
        COLORS.acked;

      ctx.shadowBlur = 18;

    }

    else if(f.state === 'lost'){

      ctx.fillStyle =
        COLORS.lost;

      ctx.shadowColor =
        COLORS.lost;

      ctx.shadowBlur = 25;

    }

    else if(f.state === 'inflight'){

      ctx.fillStyle =
        COLORS.inflight;

      ctx.shadowColor =
        COLORS.inflight;

      ctx.shadowBlur = 18;

    }

    else{

      ctx.fillStyle =
        COLORS.wait;

    }

    ctx.beginPath();

    ctx.roundRect(
      x,
      topY,
      42,
      42,
      10
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle =
      '#ffffff';

    ctx.font =
      '16px Poppins';

    ctx.fillText(
      i,
      x + 14,
      topY + 27
    );

    // Receiver Side

    if(f.state === 'acked'){

      ctx.fillStyle =
        '#f59e0b';

    }

    else{

      ctx.fillStyle =
        '#475569';

    }

    ctx.beginPath();

    ctx.roundRect(
      x,
      bottomY,
      42,
      42,
      10
    );

    ctx.fill();

    ctx.fillStyle =
      '#ffffff';

    ctx.fillText(
      i,
      x + 14,
      bottomY + 27
    );

  }

  // ===============================
  // Draw Moving Packets
  // ===============================

  frames.forEach(f=>{

    if(!f.inAir)
      return;

    ctx.beginPath();

    if(f.inAir.dir === 'fwd'){

      ctx.fillStyle =
        '#3b82f6';

      ctx.shadowColor =
        '#3b82f6';

    }

    else{

      ctx.fillStyle =
        '#10b981';

      ctx.shadowColor =
        '#10b981';

    }

    ctx.shadowBlur = 25;

    ctx.arc(
      f.inAir.x,
      f.inAir.y,
      16,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle =
      '#ffffff';

    ctx.font =
      'bold 12px Poppins';

    if(f.inAir.dir === 'ack'){

      ctx.fillText(
        'A',
        f.inAir.x - 4,
        f.inAir.y + 4
      );

    }

    else{

      ctx.fillText(
        f.id,
        f.inAir.x - 4,
        f.inAir.y + 4
      );

    }

  });

}

// ===============================
// Send Frames
// ===============================

function sendFrame(){

  for(

    let i = sBase;

    i < Math.min(
      sBase + ws,
      tf
    );

    i++

  ){

    const f =
      frames[i];

    if(
      f.state === 'wait'
    ){

      f.state =
        'inflight';

      f.inAir = {

        x:170 + (i * 55),

        y:150,

        dir:'fwd'

      };

      sentCount++;

      log(
        'Sending Frame ' +
        f.id,
        'info'
      );

    }

  }

  updateStats();

  draw();

}

// ===============================
// Advance Packets
// ===============================

function advanceInFlight(){

  frames.forEach(f=>{

    if(!f.inAir)
      return;

    // Forward Packet

    if(f.inAir.dir === 'fwd'){

      f.inAir.y += 18;

      if(f.inAir.y >= 540){

        const lost =
          Math.random() <
          lp / 100;

        if(lost){

          f.state = 'lost';

          dropCount++;

          log(
            'Frame ' +
            f.id +
            ' Lost',
            'drop'
          );

          f.inAir = null;

        }

        else{

          f.state = 'acked';

          f.inAir.dir = 'ack';

        }

        updateStats();

      }

    }

    // ACK Packet

    else{

      f.inAir.y -= 18;

      if(f.inAir.y <= 150){

        log(
          'ACK Received For Frame ' +
          f.id,
          'ack'
        );

        f.inAir = null;

        while(

          sBase < tf &&

          frames[sBase].state === 'acked'

        ){

          sBase++;

          rBase++;

        }

        updateStats();

      }

    }

  });

}

// ===============================
// Retransmission
// ===============================

function retransmitLost(){

  frames.forEach(f=>{

    if(f.state === 'lost'){

      f.state = 'inflight';

      f.inAir = {

        x:170 + (f.id * 55),

        y:150,

        dir:'fwd'

      };

      retxCount++;

      log(
        'Retransmitting Frame ' +
        f.id,
        'ret'
      );

      updateStats();

    }

  });

}

// ===============================
// Main Loop
// ===============================

function loop(){

  tick++;

  sendFrame();

  advanceInFlight();

  retransmitLost();

  draw();

}

// ===============================
// Buttons
// ===============================

$('btn-start').onclick = ()=>{

  if(running)
    return;

  running = true;

  log(
    'Simulation Started',
    'info'
  );

  timer =
    setInterval(
      loop,
      SPEEDS[sp]
    );

};

$('btn-step').onclick = ()=>{

  loop();

};

$('btn-pause').onclick = ()=>{

  if(running){

    clearInterval(timer);

    running = false;

    log(
      'Simulation Paused',
      'drop'
    );

  }

  else{

    running = true;

    timer =
      setInterval(
        loop,
        SPEEDS[sp]
      );

    log(
      'Simulation Resumed',
      'ack'
    );

  }

};

$('btn-reset').onclick = ()=>{

  clearInterval(timer);

  running = false;

  initFrames();

  log(
    'Simulation Reset',
    'info'
  );

};

// ===============================
// Sliders
// ===============================

$('ws').oninput = e => {

  ws =
    +e.target.value;

  $('ws-val').textContent =
    ws;

  updateStats();

  draw();

};

$('tf').oninput = e => {

  tf =
    +e.target.value;

  $('tf-val').textContent =
    tf;

  initFrames();

};

$('lp').oninput = e => {

  lp =
    +e.target.value;

  $('lp-val').textContent =
    lp + '%';

};

$('sp').oninput = e => {

  sp =
    +e.target.value;

  $('sp-val').textContent =
    sp + '×';

  if(running){

    clearInterval(timer);

    timer =
      setInterval(
        loop,
        SPEEDS[sp]
      );

  }

};

// ===============================
// Start
// ===============================

initFrames();

draw();