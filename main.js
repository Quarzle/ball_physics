const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");
const gravity = 1;
const friction = 0.05;
const animationSpeed = 0.85;

const keysPressed = new Set();

let scrollX = 0;
let scrollY = 0;
let zoom = 1;

// Mouse scrolling
let mousePos = { x: 0, y: 0 };
let startPos = { x: 0, y: 0 };
let startScroll = { x: 0, y: 0 };
let scrolling = false;

let startLinePos = { x: 0, y: 0 };
let drawing = false;


canvas.width = document.documentElement.clientWidth;
canvas.height = document.documentElement.clientHeight;
window.addEventListener("resize", () => {
	canvas.width = document.documentElement.clientWidth * zoom;
	canvas.height = document.documentElement.clientHeight * zoom;
});


class Line {
	constructor(x1, y1, x2, y2, width = 5, colour = "#FB1C1C") {
		this.x1 = x1;
		this.y1 = y1;
		this.x2 = x2;
		this.y2 = y2;
		this.width = width;
		this.colour = colour;
	}

	draw() {
		ctx.beginPath();
		ctx.lineWidth = this.width;
		ctx.strokeStyle = this.colour;
		ctx.moveTo(this.x1 + scrollX, this.y1 + scrollY);
		ctx.lineTo(this.x2 + scrollX, this.y2 + scrollY);
		ctx.stroke();
	}
}

class Ball {
	constructor(x, y, radius, initialVelocity = { x: 0, y: 0 }, colour = "#fed0ff") {
		this.x = x;
		this.y = y;
		this.radius = radius;
		this.colour = colour;
		this.velocity = initialVelocity;
	}

	draw() {
		ctx.fillStyle = this.colour;
		ctx.beginPath();
		ctx.arc(this.x + scrollX, this.y + scrollY, this.radius, 0, 2 * Math.PI);
		ctx.fill();
	}

	testCollision(line) {
		const dx = line.x2 - line.x1;
		const dy = line.y2 - line.y1;
		const lengthSquared = dx * dx + dy * dy;

		// Closest point on the line segment to the ball's center
		const t = lengthSquared === 0
			? 0
			: Math.max(0, Math.min(1,
				((this.x - line.x1) * dx + (this.y - line.y1) * dy) / lengthSquared
			));

		const closestX = line.x1 + t * dx;
		const closestY = line.y1 + t * dy;
		let nx = this.x - closestX;
		let ny = this.y - closestY;

		const distance = Math.hypot(nx, ny);
		const lineRadius = line.width / 2;
		const minDistance = this.radius + lineRadius;

		if (distance >= minDistance) return;

		if (distance === 0) {
			const lineLength = Math.hypot(dx, dy) || 1;
			nx = -dy / lineLength;
			ny = dx / lineLength;
		} else {
			nx /= distance;
			ny /= distance;
		}

		const overlap = minDistance - distance;
		this.x += nx * overlap;
		this.y += ny * overlap;

		const speedAlongNormal = this.velocity.x * nx + this.velocity.y * ny;
		if (speedAlongNormal < 0) {
			const restitution = 0.8; // 1 = perfectly bouncy; 0 = no bounce
			this.velocity.x -= (1 + restitution) * speedAlongNormal * nx;
			this.velocity.y -= (1 + restitution) * speedAlongNormal * ny;
		}
	}

	testBallCollision(other) {
		const dx = other.x - this.x;
		const dy = other.y - this.y;
		const distance = Math.hypot(dx, dy);
		const minDistance = this.radius + other.radius;

		if (distance === 0 || distance >= minDistance) return;

		const nx = dx / distance;
		const ny = dy / distance;

		// Separate the balls so they no longer overlap
		const overlap = minDistance - distance;
		const totalMass = this.radius + other.radius;
		this.x -= nx * overlap * (other.radius / totalMass);
		this.y -= ny * overlap * (other.radius / totalMass);
		other.x += nx * overlap * (this.radius / totalMass);
		other.y += ny * overlap * (this.radius / totalMass);

		// Exchange velocity along the collision direction.
		// This treats each ball's mass as proportional to its radius.
		const relativeVelocity =
			(this.velocity.x - other.velocity.x) * nx +
			(this.velocity.y - other.velocity.y) * ny;

		if (relativeVelocity <= 0) return;

		const restitution = 0.8;
		const impulse = (1 + restitution) * relativeVelocity /
			(1 / this.radius + 1 / other.radius);

		this.velocity.x -= impulse * nx / this.radius;
		this.velocity.y -= impulse * ny / this.radius;
		other.velocity.x += impulse * nx / other.radius;
		other.velocity.y += impulse * ny / other.radius;
	}
}

let lines = [new Line(110, 400, 290, 400)];
let balls = [new Ball(200, 50, 30)];

function tick() {
	if (activeTool == "move") {
		canvas.classList.add("grab");
	} else {
		canvas.classList.remove("grab");
	}

	const subSteps = 4;
	for (let i = 0; i < subSteps; i++) {
		physicsStep((1 / subSteps) * animationSpeed);
	}

	if (isKeyPressed("ArrowUp") || isKeyPressed("w")) {
		scrollY += 10
	}
	if (isKeyPressed("ArrowDown") || isKeyPressed("s")) {
		scrollY -= 10
	}
	if (isKeyPressed("ArrowLeft") || isKeyPressed("a")) {
		scrollX += 10
	}
	if (isKeyPressed("ArrowRight") || isKeyPressed("d")) {
		scrollX -= 10
	}

	if (scrolling) {
		const factor = canvas.width / document.documentElement.clientWidth
		const deltaX = factor * -(startPos.x - mousePos.x);
		const deltaY = factor * -(startPos.y - mousePos.y);
		scrollX = startScroll.x + deltaX;
		scrollY = startScroll.y + deltaY;
	}

	redraw();
}

function redraw() {
	ctx.clearRect(0, 0, canvas.width, canvas.height)

	for (const line of lines) {
		line.draw();
	}

	for (const ball of balls) {
		ball.draw();
	}

	if (drawing) {
		const factor = canvas.width / document.documentElement.clientWidth
		ctx.beginPath();
		ctx.lineWidth = 4;
		ctx.strokeStyle = "#ee8f7c";
		ctx.moveTo(startLinePos.x + scrollX, startLinePos.y + scrollY);
		ctx.lineTo(mousePos.x * factor, mousePos.y * factor);
		ctx.stroke();
	}
}

setInterval(tick, 16);

function physicsStep(frac) {
	for (const ball of balls) {
		ball.velocity.y += gravity * frac;

		ball.x += ball.velocity.x * frac;
		ball.y += ball.velocity.y * frac;

		const frictionFactor = Math.pow(1 - friction, 0.16 * frac);
		ball.velocity.x *= frictionFactor;
		ball.velocity.y *= frictionFactor;
	}

	for (const ball of balls) {
		for (const line of lines) {
			ball.testCollision(line);
		}
	}

	for (let i = 0; i < balls.length; i++) {
		for (let j = i + 1; j < balls.length; j++) {
			balls[i].testBallCollision(balls[j]);
		}
	}
}


canvas.addEventListener("click", (event) => {
	if (activeTool === "ball") {
		const factor = canvas.width / document.documentElement.clientWidth
		balls.push(new Ball(factor * event.x - scrollX, factor * event.y - scrollY, 30));
	}
});

document.addEventListener("keydown", (event) => {
	keysPressed.add(event.key);
	if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
		lines.pop();
	}
	if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "x" && !event.shiftKey) {
		balls.pop();
	}
});

document.addEventListener("keyup", (event) => {
	keysPressed.delete(event.key);
});

function isKeyPressed(key) {
	return keysPressed.has(key);
}


document.addEventListener("mousedown", (event) => {
	if (event.button === 1 || activeTool === "move") {
		startPos.x = event.x;
		startPos.y = event.y;
		startScroll.x = scrollX;
		startScroll.y = scrollY;
		canvas.classList.add("grabbing");
		scrolling = true;
	} else if (activeTool === "line") {
		const factor = canvas.width / document.documentElement.clientWidth
		startLinePos.x = factor * event.x - scrollX;
		startLinePos.y = factor * event.y - scrollY;
		drawing = true;
	}
	

});

document.addEventListener("mouseup", (event) => {
	if (event.button === 1 || activeTool === "move") {

		scrolling = false;
		canvas.classList.remove("grabbing");
	} else if (activeTool === "line") {
		const factor = canvas.width / document.documentElement.clientWidth
		lines.push(new Line(startLinePos.x, startLinePos.y, factor * event.x - scrollX, factor * event.y - scrollY))
		drawing = false;
	}
});

document.addEventListener("mousemove", (event) => {
	mousePos.x = event.x;
	mousePos.y = event.y;
});

function clearScreen() {
	balls.splice(0);
	lines.splice(0);
}


document.getElementById("zoomInButton").addEventListener("click", () => {
	zoom -= 0.1;

	scrollX -= document.documentElement.clientWidth * 0.1 * 0.5;
	scrollY -= document.documentElement.clientWidth * 0.1 * 0.5;

	canvas.width = document.documentElement.clientWidth * zoom;
	canvas.height = document.documentElement.clientHeight * zoom;
	redraw();
});

document.getElementById("zoomOutButton").addEventListener("click", () => {
	zoom += 0.1;

	scrollX += document.documentElement.clientWidth * 0.1 * 0.5;
	scrollY += document.documentElement.clientWidth * 0.1 * 0.5;

	canvas.width = document.documentElement.clientWidth * zoom;
	canvas.height = document.documentElement.clientHeight * zoom;
	redraw();
});


document.addEventListener("wheel", (event) => {
	event.preventDefault();
	if (event.deltaY < 0) {
		zoom -= 0.1;
		scrollX -= document.documentElement.clientWidth * 0.1 * 0.5;
		scrollY -= document.documentElement.clientWidth * 0.1 * 0.5;
	} else {
		zoom += 0.1;
		scrollX += document.documentElement.clientWidth * 0.1 * 0.5;
		scrollY += document.documentElement.clientWidth * 0.1 * 0.5;
	}

	canvas.width = document.documentElement.clientWidth * zoom;
	canvas.height = document.documentElement.clientHeight * zoom;
	redraw();
}, { passive: false });