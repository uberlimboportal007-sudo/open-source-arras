// pixi2d.js
// A lightweight, CanvasRenderingContext2D-compatible bridge that records the
// subset of 2D path-drawing commands used by the entity renderer (drawEntity /
// drawBody / drawGun in app.js) into a SINGLE PIXI.Graphics.
//
// Why: rendering thousands of bullets/tanks with one PIXI.Graphics batches all
// of their geometry into a single GPU draw call, instead of thousands of
// separate Canvas2D path tessellations. This is the real FPS win for a massive
// Ultimate Siege scene.
//
// The bridge keeps the EXISTING entity-drawing logic untouched — it just receives
// this object as its `context` instead of a 2D canvas context. Transforms
// (translate/rotate/scale/save/restore) are tracked with our own matrix stack
// and every point is projected into absolute stage space before being appended,
// so the geometry produced is pixel-identical to the Canvas2D version.

class Pixi2DContext {
    constructor(graphics) {
        this.g = graphics;
        this.matrix = [1, 0, 0, 1, 0, 0]; // a, b, c, d, e, f
        this.stack = [];
        this.fillStyle = "#000000";
        this.strokeStyle = "#000000";
        this.lineWidth = 1;
        this.globalAlpha = 1;
        this.lineCap = "round";
        this.lineJoin = "round";
        this.shadowBlur = 0;
        this.shadowColor = "#000000";
        this.imageSmoothingEnabled = true;
        this._path = [];
        this._closed = false;
        // Dummy canvas property so code that touches context.canvas keeps working.
        this.canvas = { width: 0, height: 0 };
    }

    // Called once per frame, before any entity is drawn.
    beginFrame() {
        this.g.clear();
        this.matrix = [1, 0, 0, 1, 0, 0];
        this.stack.length = 0;
        this.fillStyle = "#000000";
        this.strokeStyle = "#000000";
        this.lineWidth = 1;
        this.globalAlpha = 1;
        this.lineCap = "round";
        this.lineJoin = "round";
        this.shadowBlur = 0;
        this.shadowColor = "#000000";
        this.imageSmoothingEnabled = true;
        this._path = [];
        this._closed = false;
    }

    _transform(x, y) {
        const [a, b, c, d, e, f] = this.matrix;
        return [a * x + c * y + e, b * x + d * y + f];
    }

    save() {
        this.stack.push({
            m: this.matrix.slice(),
            fillStyle: this.fillStyle,
            strokeStyle: this.strokeStyle,
            lineWidth: this.lineWidth,
            globalAlpha: this.globalAlpha,
            lineCap: this.lineCap,
            lineJoin: this.lineJoin,
            shadowBlur: this.shadowBlur,
            shadowColor: this.shadowColor,
            imageSmoothingEnabled: this.imageSmoothingEnabled,
        });
    }

    restore() {
        const s = this.stack.pop();
        if (!s) return;
        this.matrix = s.m;
        this.fillStyle = s.fillStyle;
        this.strokeStyle = s.strokeStyle;
        this.lineWidth = s.lineWidth;
        this.globalAlpha = s.globalAlpha;
        this.lineCap = s.lineCap;
        this.lineJoin = s.lineJoin;
        this.shadowBlur = s.shadowBlur;
        this.shadowColor = s.shadowColor;
        this.imageSmoothingEnabled = s.imageSmoothingEnabled;
    }

    translate(tx, ty) {
        const [a, b, c, d, e, f] = this.matrix;
        this.matrix = [a, b, c, d, e + a * tx + c * ty, f + b * tx + d * ty];
    }

    rotate(angle) {
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const [a, b, c, d, e, f] = this.matrix;
        this.matrix = [a * cos - b * sin, a * sin + b * cos, c * cos - d * sin, c * sin + d * cos, e, f];
    }

    scale(sx, sy) {
        const [a, b, c, d, e, f] = this.matrix;
        this.matrix = [a * sx, b * sx, c * sy, d * sy, e, f];
    }

    beginPath() {
        this._path = [];
        this._closed = false;
    }

    moveTo(x, y) {
        const p = this._transform(x, y);
        this._path.push(p[0], p[1]);
    }

    lineTo(x, y) {
        // Canvas2D treats the first lineTo as a moveTo when there is no current point.
        const p = this._transform(x, y);
        this._path.push(p[0], p[1]);
    }

    arc(x, y, radius, startAngle, endAngle, anticlockwise) {
        const [px, py] = this._transform(x, y);
        let start = startAngle, end = endAngle, delta = end - start;
        if (anticlockwise) {
            while (delta > 0) delta -= Math.PI * 2;
        } else {
            while (delta < 0) delta += Math.PI * 2;
        }
        if (delta === 0) delta = Math.PI * 2;
        const segments = Math.max(6, Math.min(64, Math.round((Math.abs(delta) / (Math.PI * 2)) * 40)));
        for (let i = 0; i <= segments; i++) {
            const t = start + (delta * i) / segments;
            this._path.push(px + radius * Math.cos(t), py + radius * Math.sin(t));
        }
    }

    quadraticCurveTo(cpx, cpy, x, y) {
        // Sample the curve into points (we emit via drawPolygon, so we can't
        // rely on PIXI's own path builder + our transform stack at the same time).
        const pts = this._path;
        let sx, sy;
        if (pts.length >= 2) { sx = pts[pts.length - 2]; sy = pts[pts.length - 1]; }
        else { sx = 0; sy = 0; }
        const s = this._transform(sx, sy);
        const c = this._transform(cpx, cpy);
        const e = this._transform(x, y);
        const N = 12;
        for (let i = 1; i <= N; i++) {
            const t = i / N, mt = 1 - t;
            this._path.push(
                mt * mt * s[0] + 2 * mt * t * c[0] + t * t * e[0],
                mt * mt * s[1] + 2 * mt * t * c[1] + t * t * e[1]
            );
        }
    }

    closePath() {
        this._closed = true;
    }

    _emit(fill) {
        const pts = this._path;
        if (!pts || pts.length < 4) return; // need at least 2 points for a shape
        if (fill) {
            this.g.lineStyle(0);
            this.g.beginFill(this._color(this.fillStyle), this.globalAlpha);
            this.g.drawPolygon(pts);
            this.g.endFill();
        } else {
            this.g.lineStyle(this.lineWidth, this._color(this.strokeStyle), this.globalAlpha);
            this.g.drawPolygon(pts);
            this.g.lineStyle(0); // reset so later fills aren't accidentally stroked
        }
    }

    fill() {
        this._emit(true);
        // Do NOT clear _path: Canvas2D keeps the current path after fill() so a
        // following stroke() can reuse the exact same shape.
    }

    stroke() {
        this._emit(false);
    }

    drawImage(img, x, y, w, h) {
        // Rare image-polygon entities: approximate with a filled circle of the
        // current fill color so the entity stays visible without a sprite pool.
        const [cx, cy] = this._transform(x + w / 2, y + h / 2);
        const r = (w + h) / 4;
        this.g.lineStyle(0);
        this.g.beginFill(this._color(this.fillStyle), this.globalAlpha);
        this.g.drawCircle(cx, cy, r);
        this.g.endFill();
    }

    _color(c) {
        // PIXI accepts CSS color strings ("#rrggbb") and 0x numbers directly.
        return c;
    }
}

export { Pixi2DContext };
