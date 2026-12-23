let activeTool = "move";

const toolSelect = document.querySelector(".tool_select");
const tools = Array.from(toolSelect.children);

tools.forEach(element => {
	element.addEventListener("click", () => {
		if (element.classList.contains("clear")) {
			clearScreen();
		}
		if (element.classList.contains("separate")) {
			return;
		}
		tools.forEach(tool => tool.classList.remove("selected"));

		element.classList.add("selected");
		activeTool = element.dataset.tool;
		console.log(activeTool);
	});
});

document.addEventListener("keydown", (event) => {
	if (event.key === "1") {
		tools.forEach(tool => tool.classList.remove("selected"));
		let tool = document.getElementById("moveButton");
		tool.classList.add("selected");
		activeTool = tool.dataset.tool;
		console.log(activeTool);
	}
	if (event.key === "2") {
		tools.forEach(tool => tool.classList.remove("selected"));
		let tool = document.getElementById("ballButton");
		tool.classList.add("selected");
		activeTool = tool.dataset.tool;
		console.log(activeTool);
	}
	if (event.key === "3") {
		tools.forEach(tool => tool.classList.remove("selected"));
		let tool = document.getElementById("lineButton");
		tool.classList.add("selected");
		activeTool = tool.dataset.tool;
		console.log(activeTool);
	}
});