// Changes to how three.js itself lights things: shadows that soften with distance, and light that soaks into leaves and flesh.
import * as THREE from 'three';
const K = THREE.ShaderChunk, swap = (k, a, b) => { if (!K[k].includes(a)) throw new Error('light.js: ' + k + ' changed'); K[k] = K[k].replace(a, b); };
// Soft shadows. A shadow is crisp where an object touches the ground and blurs the further it falls, as real ones do.
// First look for what is in the way, then blur by how far away that is. shadowRadius carries map units per metre of blur.
// A radius below zero asks for the quick kind: five looks with one fixed blur, for slower computers.
{ const k = K.shadowmap_pars_fragment, i = k.indexOf('vec2 texelSize', k.indexOf('SHADOWMAP_TYPE_PCF_SOFT')), j = k.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if (i < 0 || j < 0) throw new Error('light.js: shadows changed');
  K.shadowmap_pars_fragment = k.slice(0, i) + `float tx = 1. / shadowMapSize.x, slope = .055 / abs(shadowRadius), an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sr = clamp(shadowRadius * .03, tx * 2., tx * 14.), bz = 0., bn = 0.;
      if (shadowRadius < 0.) { shadow = 0.; for (float i = 0.; i < 5.; i++) { float r = sqrt((i + .5) / 5.) * tx * 1.7, a = i * 2.39996 + an; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r, shadowCoord.z - r * slope); } shadow /= 5.; }
      else { for (float i = 0.; i < 6.; i++) { float r = sqrt((i + .5) / 6.) * sr, a = i * 2.39996 + an, d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r)); if (d < shadowCoord.z - r * slope) { bz += d; bn += 1.; } }
      if (bn > 0.) { float pen = clamp((shadowCoord.z - bz / bn) * shadowRadius, tx * 1.3, tx * 12.); shadow = 0.;
        for (float i = 0.; i < 14.; i++) { float r = sqrt((i + .5) / 14.) * pen, a = i * 2.39996 + an; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r, shadowCoord.z - r * slope); }
        shadow /= 14.; } }
		` + k.slice(j); }
// Subsurface light. SOFTLIT is the colour that comes through: light wraps past the edge and glows from behind.
swap('lights_physical_pars_fragment', 'vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
	#ifdef SOFTLIT
	{ float nl = dot(geometryNormal, directLight.direction), wrap = max(0., (nl + .55) / 1.55) - max(0., nl) * .8, back = pow(max(0., dot(-geometryViewDir, normalize(directLight.direction + geometryNormal * .35))), 3.);
	reflectedLight.directDiffuse += directLight.color * (max(0., wrap) * .55 + back * 1.4) * SOFTLIT * BRDF_Lambert(material.diffuseColor); }
	#endif`);
export const softlit = (m, c) => { m.defines = { ...m.defines, SOFTLIT: `vec3(${c.map(v => v.toFixed(3)).join()})` }; return m; };
