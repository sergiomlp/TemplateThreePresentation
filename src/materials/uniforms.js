import gsap from 'gsap';

// Compartido por todos los materiales: un solo valor de tiempo
export const time = { value: 0 };
export const bindTime = (onTick) => onTick((_, elapsed) => { time.value = elapsed; });

/** Devuelve [objeto, clave] del uniform o de la propiedad del material */
function locate(material, name) {
  const uniform = material.uniforms?.[name] ?? material.userData.uniforms?.[name];
  if (uniform) return [uniform, 'value'];
  if (typeof material[name] === 'number') return [material, name];
  return null;
}

export function setUniform(material, name, value) {
  const found = locate(material, name);
  if (found) found[0][found[1]] = value;
}

export function tweenUniform(material, name, to, duration = 1) {
  const found = locate(material, name);
  if (!found) return console.warn(`"${name}" no existe en el material ${material.name || material.type}`);
  const [object, key] = found;
  gsap.killTweensOf(object, key);
  if (!duration) object[key] = to;
  else gsap.to(object, { [key]: to, duration });
}
