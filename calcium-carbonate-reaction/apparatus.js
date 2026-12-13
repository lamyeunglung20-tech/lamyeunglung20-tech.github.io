import * as THREE from './vendor/three.module.js';
import { END_REACTION, measure } from './model.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, roughness = .61, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const sphere = new THREE.SphereGeometry(1, 18, 12);
const liquidY = 1.55;
const cottonY = 3.47;

function mesh(group, geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  group.add(item);
  return item;
}

function transparent(color, opacity, side = THREE.FrontSide) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side, depthWrite: false });
}

function roundedBody(width, height, depth, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const s = new THREE.Shape();
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  const body = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSegments: 3,
    bevelSize: .034, bevelThickness: .034, curveSegments: 8 });
  body.translate(0, 0, -depth / 2);
  return body;
}

function makeShadow(group) {
  const image = document.createElement('canvas');
  image.width = image.height = 128;
  const ctx = image.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 17, 64, 64, 63);
  gradient.addColorStop(0, '#152c45a2');
  gradient.addColorStop(.61, '#243f5c43');
  gradient.addColorStop(1, '#243f5c00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  const paper = mesh(group, new THREE.PlaneGeometry(4.1, 2.85),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }), .13, .01, .16);
  paper.rotation.x = -Math.PI / 2;
  paper.renderOrder = -2;
}

function makeScale(group) {
  makeShadow(group);
  mesh(group, roundedBody(2.92, .49, 1.69, .10), mat(0x385167), 0, .34);
  mesh(group, roundedBody(2.84, .09, 1.66, .042), mat(0x90a4b5, .46, .12), 0, .62);
  mesh(group, new THREE.CylinderGeometry(.57, .51, .15, 48), mat(0x43576a), 0, .725);
  mesh(group, roundedBody(2.46, .073, 1.48, .031), mat(0xb3c2cb, .4, .35), 0, .82);
  const foot = new THREE.CylinderGeometry(.135, .146, .11, 20);
  for (const x of [-1.18, 1.18]) for (const z of [-.65, .65]) {
    mesh(group, foot, mat(0x303a47), x, .055, z);
  }
  mesh(group, roundedBody(1.59, .316, .035, .04), mat(0x192d3c), 0, .35, .887);
  for (const x of [-1.103, 1.103]) {
    mesh(group, roundedBody(.23, .105, .036, .032), mat(0x7797b3), x, .305, .893);
  }

  const screen = document.createElement('canvas');
  screen.width = 480;
  screen.height = 114;
  const ctx = screen.getContext('2d');
  const texture = new THREE.CanvasTexture(screen);
  texture.colorSpace = THREE.SRGBColorSpace;
  mesh(group, new THREE.PlaneGeometry(1.48, .263),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), 0, .35, .944);
  let last = '';
  return (mass) => {
    const reading = mass.toFixed(2);
    if (reading === last) return;
    last = reading;
    ctx.fillStyle = '#162f37';
    ctx.fillRect(0, 0, screen.width, screen.height);
    ctx.fillStyle = '#1e4144';
    ctx.fillRect(7, 7, screen.width - 14, screen.height - 14);
    ctx.font = '650 77px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#ddfce9';
    ctx.textBaseline = 'middle';
    ctx.fillText(reading, 23, 61);
    ctx.font = '600 41px ui-monospace, Menlo, monospace';
    ctx.fillText('g', 411, 67);
    texture.needsUpdate = true;
  };
}

function glassMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec3 facing; void main(){ facing=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: [
      'varying vec3 facing;',
      'void main(){',
      'float edge=1.0-smoothstep(0.04,0.51,abs(normalize(facing).z));',
      'vec3 glass=mix(vec3(.84,.95,1.0),vec3(.17,.38,.57),edge*.82);',
      'gl_FragColor=vec4(glass,mix(.09,.74,edge));',
      '#include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
}

function lathe(points) {
  return new THREE.LatheGeometry(points.map(([x,y]) => new THREE.Vector2(x,y)), 96);
}
function rim(group, radius, stroke, y, material, order) {
  const ring = mesh(group, new THREE.TorusGeometry(radius, stroke, 10, 96), material, 0, y);
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = order;
}
function disk(group, radius, y, material, order) {
  const base = mesh(group, new THREE.CircleGeometry(radius, 96), material, 0, y);
  base.rotation.x = -Math.PI / 2;
  base.renderOrder = order;
}

function makeFlask(group) {
  const outline = lathe([[.758,.876],[.868,.892],[.936,.96],[.925,1.06],[.865,1.26],
    [.585,2.11],[.337,2.88],[.29,3.045],[.29,3.54],[.326,3.55],[.326,3.59]]);
  mesh(group, outline, transparent(0xeaf8ff,.23,THREE.BackSide)).renderOrder = -1;
  mesh(group, outline, glassMaterial()).renderOrder = 6;
  rim(group,.325,.024,3.577,transparent(0x5985a2,.77),7);
  rim(group,.89,.022,.932,transparent(0x729eb8,.63),7);
  disk(group,.87,.907,transparent(0xc2dde7,.55),1);

  const liquid = lathe([[.81,.921],[.88,.975],[.871,1.081],[.791,1.32],[.715,liquidY]]);
  mesh(group, liquid, transparent(0x83b9d5,.68,THREE.BackSide)).renderOrder = 0;
  mesh(group, liquid, transparent(0xadd4e8,.25)).renderOrder = 3;
  disk(group,.715,liquidY,transparent(0xd5edf8,.68),4);
  rim(group,.714,.013,liquidY,transparent(0xf1fcff,.91),5);

  const shoulder = new THREE.CatmullRomCurve3([
    V(-.64,1.11,.56),V(-.59,1.36,.53),V(-.48,1.77,.45),V(-.38,2.16,.35),V(-.327,2.49,.269),
  ]);
  mesh(group,new THREE.TubeGeometry(shoulder,38,.014,7),transparent(0xf0faff,.72)).renderOrder = 7;
  const stopper = mat(0xf3f4ee,.96);
  for (let i=0;i<21;i++) {
    const angle=i*2.39996;
    const radius=.205*Math.sqrt((i%8)/8);
    const tuft=mesh(group,sphere,stopper,Math.cos(angle)*radius,
      cottonY + (i%5 - 2)*.051,Math.sin(angle)*radius);
    tuft.scale.set(.088+(i%3)*.018,.102+(i%4)*.018,.104+(i%2)*.014);
  }
}

function makeChips(group) {
  const geometry = new THREE.DodecahedronGeometry(1, 0);
  const colours = [mat(0xfffaf0, .84), mat(0xd9dace, .88), mat(0xf1ebd9, .89)];
  const placement = [[-.38,.19,.14],[-.17,.30,.14],[.12,.31,.16],[.40,.24,.15],
    [-.28,-.10,.15],[.01,.04,.16],[.29,-.06,.13],[-.04,-.25,.12]];
  const chips = placement.map(([x,z,size],index) => {
    const piece = mesh(group,geometry,colours[index % colours.length],x,.93,z);
    piece.rotation.set(index * .53, index * 1.29, index * .41);
    return { piece, size };
  });

  return remaining => {
    const fraction = Math.cbrt(remaining);
    for (const { piece, size } of chips) {
      const width = size * fraction;
      piece.visible = width > .002;
      piece.position.y = .923 + width * .53;
      piece.scale.set(width, width * .63, width * .86);
    }
  };
}

const particleOrigin = new THREE.Object3D();
function timeAtEscapedFraction(fraction) {
  let start = 0;
  let end = END_REACTION;
  for (let i = 0; i < 14; i++) {
    const mid = (start + end) / 2;
    if (measure(mid).escapedFraction < fraction) start = mid;
    else end = mid;
  }
  return (start + end) / 2;
}

function makeBubbleStream(group, reduceMotion) {
  const stream = Array.from({ length: 154 }, (_, i) => {
    const u = (i + .17) / 154;
    const angle = i * 2.39996;
    return { born: timeAtEscapedFraction(u), angle,
      radius: .10 + (i % 9) * .044, size: .017 + (i % 5) * .006, lifetime: 8 + (i % 4) * 1.3 };
  });
  const bubbles = new THREE.InstancedMesh(sphere,transparent(0xf6fdff,.73),38);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 5;
  group.add(bubbles);

  return time => {
    let count = 0;
    if (time > 0 && time < END_REACTION) {
      for (const p of stream) {
        const age = time - p.born;
        if (age < 0 || age > p.lifetime || count >= 38) continue;
        const progress = age / p.lifetime;
        const drift = reduceMotion.matches ? 0 : Math.sin(progress * 6 + p.angle) * .035;
        const radius = p.radius * Math.max(.09,1 - progress*1.18);
        let y;
        if (progress < .64) y = 1.046 + progress / .64 * (liquidY - 1.046);
        else y = liquidY + ((progress - .64) / .36) * 2.28;
        if (y > liquidY && progress < .91) continue;
        particleOrigin.position.set(Math.cos(p.angle) * radius + drift,y,Math.sin(p.angle) * radius + .02);
        const scale = p.size * (progress > .64 ? .53 : 1 + progress * .25);
        particleOrigin.scale.setScalar(scale);
        particleOrigin.updateMatrix();
        bubbles.setMatrixAt(count++,particleOrigin.matrix);
      }
    }
    bubbles.count = count;
    bubbles.instanceMatrix.needsUpdate = true;
  };
}

export function createApparatus(mount, current, reduceMotion, onLoss) {
  const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  mount.append(renderer.domElement);
  const world = new THREE.Scene();
  world.add(new THREE.HemisphereLight(0xfdfdff,0x9eafc0,1.65));
  const key = new THREE.DirectionalLight(0xf3f9ff,2.15);
  key.position.set(-3,5,6);
  world.add(key);
  const fill = new THREE.DirectionalLight(0xcde6ff,1.24);
  fill.position.set(4,4,-4);
  world.add(fill);

  const camera = new THREE.OrthographicCamera(-4,4,2.14,-2.14,.1,35);
  const object = new THREE.Group();
  world.add(object);
  const updateScale = makeScale(object);
  makeFlask(object);
  const updateChips = makeChips(object);
  const updateBubbles = makeBubbleStream(object,reduceMotion);
  let angle = .14;
  let drag;
  let lost = false;

  function setAngle(value) {
    angle = value;
    camera.position.set(Math.sin(angle)*11,4.9,Math.cos(angle)*11);
    camera.lookAt(0,1.91,0);
  }

  function draw(state) {
    if (lost) return;
    updateScale(state.mass);
    updateChips(state.remainingSolid);
    updateBubbles(state.time);
    renderer.render(world,camera);
  }

  function resize() {
    const {clientWidth: width, clientHeight: height} = mount;
    if (!width || !height || lost) return;
    const aspect=width/height;
    const halfHeight=Math.max(2.12,1.75/aspect);
    camera.left=-halfHeight*aspect;
    camera.right=halfHeight*aspect;
    camera.top=halfHeight;
    camera.bottom=-halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    draw(current());
  }
  setAngle(angle);
  const observer=new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  renderer.domElement.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    drag={id:event.pointerId,start:event.clientX,angle};
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    setAngle(THREE.MathUtils.clamp(drag.angle-(event.clientX-drag.start)*.005,-.48,.48));
    draw(current());
  });
  renderer.domElement.addEventListener('lostpointercapture',()=>{drag=undefined;});
  renderer.domElement.addEventListener('webglcontextlost',()=>{
    lost=true;
    observer.disconnect();
    renderer.domElement.remove();
    onLoss();
  },{once:true});

  return { draw, resetView() { setAngle(.14); draw(current()); } };
}
