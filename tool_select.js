let activeTool = "move";

const toolSelect = document.querySelector(".tool_select");
const tools = Array.from(toolSelect.children);

tools.forEach(element => {
  element.addEventListener("click", () => {
    tools.forEach(tool => tool.classList.remove("selected"));

    element.classList.add("selected");
    activeTool = element.dataset.tool;
    console.log(activeTool);
  });
});
