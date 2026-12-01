export class Rect {
    constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; }
    get centerx() { return this.x + this.w / 2; }
    get centery() { return this.y + this.h / 2; }
    get center() { return [this.centerx, this.centery]; }
    move(dx, dy) { return new Rect(this.x + dx, this.y + dy, this.w, this.h); }
    colliderect(o) {
        return this.x < o.x + o.w && this.x + this.w > o.x &&
            this.y < o.y + o.h && this.y + this.h > o.y;
    }
    collidepoint(px, py) {
        return px >= this.x && px < this.x + this.w &&
            py >= this.y && py < this.y + this.h;
    }
}