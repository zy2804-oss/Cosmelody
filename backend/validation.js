export const kinds = Object.freeze({
  Song:'Music', Album:'Music', Film:'Screen', Series:'Screen',
  Book:'Books', Person:'People', Game:'Games'
});

export function exact(value, fields) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value,key));
}

export function plain(value, max, optional = false) {
  return typeof value === 'string' && value.length <= max && (optional || value.trim()) &&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]|(?:https?:|data:|javascript:|www\.)|[<>]/i.test(value);
}

export const norm = s => s.normalize('NFKC').trim().toLowerCase().replace(/[\s\p{P}]+/gu,'');

function validRef(w) {
  return exact(w,['title','by','year','kind']) && plain(w.title,160) && plain(w.by,160,true) &&
    typeof w.year === 'string' && /^(?:\d{4})?$/.test(w.year) &&
    typeof w.kind === 'string' && Object.hasOwn(kinds,w.kind);
}

export function validate(body, explore) {
  if (!exact(body,explore ? ['star'] : ['a','b'])) return null;
  const refs = explore ? [body.star] : [body.a,body.b];
  if (!refs.every(validRef)) return null;
  const safe = refs.map(w => ({title:w.title.trim(),by:w.by.trim(),year:w.year,kind:w.kind}));
  if (!explore && safe[0].kind === safe[1].kind && norm(safe[0].title) === norm(safe[1].title)
      && norm(safe[0].by) === norm(safe[1].by) && safe[0].year === safe[1].year) return null;
  return safe;
}

// Enforce limits even when a request is streamed without Content-Length.
export async function jsonBounded(message, limit) {
  if (Number(message.headers.get('content-length')) > limit || !message.body) throw Error('size');
  const reader = message.body.getReader();
  let length = 0, data = '';
  const decoder = new TextDecoder('utf-8',{fatal:true});
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw Error('size');
      data += decoder.decode(value,{stream:true});
    }
    return JSON.parse(data + decoder.decode());
  } finally {
    reader.cancel().catch(() => {});
  }
}

export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2,'0')).join('');
}
