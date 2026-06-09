const THREE = require('three');
console.log('SRGBColorSpace' in THREE, THREE.SRGBColorSpace);
console.log('sRGBEncoding' in THREE, THREE.sRGBEncoding);
console.log(Object.getOwnPropertyNames(THREE.Texture.prototype).slice(0,20));
