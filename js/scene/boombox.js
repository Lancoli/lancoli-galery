// The radio set (Orlando Blast's boombox), shared by horla.js and the Galerie.
// Classic script so pages opened from disk keep working: window.LancoliBoombox.build(THREE, materials).
// Returns { group, domes, reels } — domes are the speaker caps, reels the cassette spools (both animated by callers).
(() => {
    const build = (THREE, materials = {}) => {
        const shell = materials.shell || new THREE.MeshStandardMaterial({ color: 0x6a6f77, metalness: .7, roughness: .34 });
        const dark = materials.dark || new THREE.MeshStandardMaterial({ color: 0x0c0d0f, metalness: .2, roughness: .85 });
        const chrome = materials.chrome || new THREE.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 1, roughness: .2 });
        const dial = materials.dial || new THREE.MeshStandardMaterial({ color: 0x1a0d04, emissive: 0xff8a2a, emissiveIntensity: .5 });

        const box = (w, h, d, material, x = 0, y = 0, z = 0) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.position.set(x, y, z);
            return mesh;
        };
        const disc = (radius, depth, material, x = 0, y = 0, z = 0) => {
            const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 40), material);
            mesh.rotation.x = Math.PI / 2;
            mesh.position.set(x, y, z);
            return mesh;
        };

        const group = new THREE.Group();
        group.add(box(4.4, 2.3, 1.1, shell));
        group.add(box(4.2, .5, .04, dark, 0, .72, .56));          // tuner strip
        group.add(box(2.2, .1, .03, dial, -.7, .78, .59));        // lit dial
        group.add(box(1.2, .78, .06, dark, 0, -.32, .56));        // cassette door
        group.add(box(3.5, .1, .1, chrome, 0, 1.72, 0));          // handle
        group.add(box(.1, .6, .1, chrome, -1.75, 1.42, 0), box(.1, .6, .1, chrome, 1.75, 1.42, 0));
        for (let i = 0; i < 6; i++) group.add(box(.22, .08, .3, chrome, -.7 + i * .28, 1.19, .2));
        for (let i = 0; i < 3; i++) group.add(disc(.11, .1, chrome, 1 + i * .36, .72, .6));
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.3, 8), chrome);
        antenna.position.set(1.75, 1.65, -.35);
        antenna.rotation.z = -.55;
        group.add(antenna);
        const domes = [-1.45, 1.45].map((x) => {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(.76, .06, 16, 56), chrome);
            ring.position.set(x, -.3, .56);
            const dome = new THREE.Mesh(new THREE.SphereGeometry(.24, 28, 14), shell);
            dome.position.set(x, -.3, .56);
            dome.scale.z = .45;
            group.add(ring, disc(.7, .08, dark, x, -.3, .54), dome);
            return dome;
        });
        const reels = [-.27, .27].map((x) => {
            const reel = new THREE.Group();
            reel.position.set(x, -.32, .6);
            reel.add(disc(.13, .03, chrome));
            for (let i = 0; i < 3; i++) {
                const spoke = box(.2, .035, .04, dark);
                spoke.rotation.z = (i * Math.PI) / 3;
                reel.add(spoke);
            }
            group.add(reel);
            return reel;
        });
        return { group, domes, reels };
    };
    window.LancoliBoombox = { build };
})();
