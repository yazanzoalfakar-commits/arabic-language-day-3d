// النظر بتحريك الجهاز: ارفع الجوال أو الآيباد فيرتفع المشهد، ولفّه فيلتفت معك
import * as THREE from 'three';

const rad = THREE.MathUtils.degToRad, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export function createGyro(onReady){
  const eu = new THREE.Euler(), q = new THREE.Quaternion(), flip = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), turn = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1), f = new THREE.Vector3();
  const s = { on: true, ready: false, yaw: 0, pitch: 0 }; let ty = 0, tp = 0, ly = null, p0 = null, listening = false;
  const angle = () => screen.orientation?.angle ?? window.orientation ?? 0;
  const forget = () => { ly = p0 = null; };
  function read(e){
    if (e.beta === null || e.gamma === null || (!e.alpha && !e.beta && !e.gamma)) return;
    if (!s.ready){ s.ready = true; onReady(); }
    if (!s.on) return;
    eu.set(rad(e.beta), rad(e.alpha || 0), -rad(e.gamma), 'YXZ'); q.setFromEuler(eu).multiply(flip).multiply(turn.setFromAxisAngle(zAxis, -rad(angle())));
    f.set(0, 0, -1).applyQuaternion(q); const p = Math.asin(Math.max(-1, Math.min(1, f.y))), y = Math.atan2(-f.x, -f.z);
    // نحسب الفرق عن وضعية المسك عند الدخول، فلا يهم إن كان الجهاز مائلًا من البداية
    if (p0 === null) p0 = p - tp; tp = p - p0;
    if (Math.abs(p) > 1.4){ ly = null; return; }          // الجهاز شبه مستلقٍ: الاتجاه الأفقي غير موثوق
    if (ly !== null) ty += wrapPi(y - ly); ly = y;
  }
  s.start = async () => {                               // آبل تطلب إذن الزائر، ولا يُطلب إلا من ضغطة
    const E = window.DeviceOrientationEvent; if (!E) return 'none';
    let r = 'granted'; if (E.requestPermission) try { r = await E.requestPermission(); } catch { return 'retry'; }
    if (!listening){ listening = true; addEventListener('deviceorientation', read); (screen.orientation || window).addEventListener?.(screen.orientation ? 'change' : 'orientationchange', forget); }
    return r === 'granted' ? 'ok' : 'denied';
  };
  s.toggle = v => { s.on = v; forget(); };
  s.zero = () => { s.yaw = s.pitch = ty = tp = 0; forget(); };
  s.step = dt => { const k = 1 - Math.exp(-dt * 14); s.yaw += (ty - s.yaw) * k; s.pitch += (tp - s.pitch) * k; };
  return s;
}
