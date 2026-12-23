"use strict";

// The tour only changes in-memory examples. It never opens a real session.
(() => {
  const view = document.querySelector("#walkthrough");
  const get = id => view.querySelector("#" + id);
  const hosts = {PC: "windows", Mac: "apple", NAS: "synology"};
  const examples = [
    {
      keywords: /\b(csv|export|orders|comma)\b/i, project: "Orders", icon: "orders", path: "Orders/reports", host: "NAS", category: "Applications",
      title: "Fix the CSV export",
      opening: {question: "Can you fix the extra column in our CSV?",
        finding: "I found a name with a comma. Maya, which row should I test?"},
      author: "Maya", question: "Try “Taylor, Sam”. Keep the full name in one cell.",
      finding: "Fixed. The exporter now quotes the name. I added that row to the tests.",
      check: "3 columns · 8 tests passed", command: "npm test -- export"
    },
    {
      keywords: /\b(icon|retina|studio)\b/i, project: "Studio", icon: "studio", path: "Studio", host: "Mac", category: "Design",
      title: "Check the app icon", question: "Is the icon sharp on a Retina display?",
      finding: "The toolbar was loading a small preview. It now uses the full resolution artwork.",
      check: "2 image sizes verified", command: "swift test --filter Icon"
    },
    {
      keywords: /\b(print|footer|press|layout)\b/i, project: "Press", icon: "press", path: "Press", host: "PC", category: "Websites",
      title: "Repair print layout", question: "Can the last page keep its footer?",
      finding: "The print stylesheet hid the final footer. I restored it and checked both paper sizes.",
      check: "A4 and Letter passed", command: "npm test -- print"
    }
  ];
  const curtain = view.querySelector(".curtain");
  const dialog = curtain.querySelector(".dialog");
  // WebKit blocks parent-installed handlers in script-disabled frames.
  // Mount only trusted, static templates. Insert visitor input as text.
  const workspace = get("workspace");
  function mount(frame, kind) {
    const doc = frame.contentDocument;
    doc.documentElement.lang = "en";
    for (const name of [kind, "sample"]) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("./" + name + ".css?v=7", location.href);
      doc.head.append(link);
    }
    doc.body.append(doc.importNode(get("tour-" + kind).content, true));
    // A fragment in an about:blank frame resolves against the landing page.
    // Keep sample actions local even when a browser follows the link itself.
    for (const control of doc.querySelectorAll('a[href="#"]')) {
      control.removeAttribute("href");
      control.setAttribute("role", "button");
      control.tabIndex = 0;
    }
    doc.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && event.target.matches('a[role="button"]')) {
        event.preventDefault();
        event.target.click();
      }
    });
    return doc;
  }
  const overview = mount(workspace, "overview");
  const side = selector => overview.querySelector(selector);
  const frame = overview.createElement("iframe");
  frame.title = "Sample conversation";
  side("#conversation-pane").append(frame);
  const conversation = mount(frame, "chat");
  const chat = selector => conversation.querySelector(selector);
  const narrow = frame.contentWindow.matchMedia("(max-width:32rem)");
  const actions = chat(".conversation-actions");
  const pins = chat(".tools .action-pins");
  const menu = chat(".conversation-menu");
  function layoutActions() {
    actions.open = false;
    actions.hidden = !narrow.matches;
    pins.hidden = narrow.matches;
    if (narrow.matches) menu.append(...pins.children);
    else pins.append(...menu.children);
  }
  narrow.addEventListener("change", layoutActions);
  conversation.addEventListener("click", event => {
    if (!event.target.closest(".conversation-actions summary")) actions.open = false;
  });
  layoutActions();
  // Keep the full layout while making device and account controls preview-only.
  for (const doc of [overview, conversation]) {
    for (const control of doc.querySelectorAll(
      ".prompt-attach,.session-mic,#dispatch-model,#hands-free,#command-toggle,#feature-settings,#whats-new-toggle,#conversationPriority"
    )) {
      control.setAttribute("aria-disabled","true");
      control.title = "Preview only";
      control.inert = true;
    }
  }
  const taskInput = side("#dispatch-prompt");
  const search = side("#session-search");
  const rowTemplate = side("#open-sessions li");
  const messages = chat("#messages");
  const pair = [...messages.children];
  const prompt = chat("#prompt");
  const color = matchMedia("(prefers-color-scheme: dark)");
  function syncTheme() {
    const theme = document.documentElement.dataset.theme || (color.matches ? "dark" : "light");
    for (const doc of [overview, conversation]) doc.documentElement.dataset.theme = theme;
    side("#theme-toggle").setAttribute("aria-pressed", String(theme === "dark"));
  }
  new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
  color.addEventListener("change", syncTheme);
  side("#theme-toggle").onclick = () => document.querySelector("#theme").click();
  syncTheme();
  const wide = workspace.contentWindow.matchMedia("(min-width:45rem)");
  const syncLayout = () => conversation.documentElement.toggleAttribute("data-split", wide.matches);
  wide.addEventListener("change", syncLayout);
  syncLayout();
  const hint = get("demo-hint");
  const initialHint = hint.innerHTML;
  let sessions, projects, checkouts, current, filter, mode, action, destination, opener, category;
  const repository = item => item.parent || item.project;
  function element(tag, cls, label) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    return node;
  }
  function button(label, fn) {
    const b = element("button", "", label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function icon(id) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS(svg.namespaceURI, "use");
    use.setAttribute("href", "#" + id);
    svg.setAttribute("aria-hidden", "true");
    svg.append(use);
    return svg;
  }
  function projectLabel(item) {
    const result = element("span", "project-label");
    const tile = element("span", "tile " + item.icon);
    tile.append(icon(item.icon));
    const host = element("span", "host", item.host);
    host.prepend(icon(hosts[item.host]));
    result.append(tile, element("b", "", item.project), host);
    return result;
  }
  function setPressed(group, label) {
    [...group.children].forEach(b => b.setAttribute("aria-pressed", String(b.textContent === label)));
  }
  function chooseHost(group, labels, selected, choose) {
    group.replaceChildren();
    for (const name of labels) {
      const b = button(name, () => {
        setPressed(group, name);
        choose(name);
      });
      if (hosts[name]) b.prepend(icon(hosts[name]));
      group.append(b);
    }
    setPressed(group, selected);
  }
  function label(node, text, host) {
    node.lastChild.textContent = text;
    if (host) {
      node.querySelector("use").setAttribute("href", "#" + hosts[host]);
      node.dataset.machine = host.toLowerCase();
      node.title = host;
    }
  }
  side("#portal-home").onclick = () => reset();
  function select(item) {
    current = item;
    renderChat();
    renderList();
    hint.textContent = item.project + " runs on the " + item.host + ". Switch views, transfer the chat or share it with a collaborator.";
  }
  function renderList() {
    const query = search.value.trim().toLowerCase();
    const rows = side("#open-sessions");
    const visible = sessions.filter(item => (filter === "all" || item.host.toLowerCase() === filter)
      && [item.title,item.project,item.question,item.finding,item.author,item.opening?.question,item.opening?.finding].join(" ").toLowerCase().includes(query));
    const sort = side("#conversationSort").value;
    if (["oldest","stale","fixed"].includes(sort)) visible.reverse();
    if (["project","title"].includes(sort)) visible.sort((a,b) => a[sort].localeCompare(b[sort]));
    rows.replaceChildren();
    for (const item of visible) {
      const row = rowTemplate.cloneNode(true);
      const link = row.querySelector(".open-chat");
      link.querySelector(".session-title").textContent = item.title;
      link.setAttribute("aria-label",item.title);
      if (current !== item || frame.hidden) link.removeAttribute("aria-current");
      row.onclick = event => {
        if (event.target.closest("button, input, select")) return;
        event.preventDefault();
        select(item);
      };
      label(row.querySelector(".session-project"),item.project);
      label(row.querySelector(".machine-badge"),item.host,item.host);
      row.dataset.machine = item.host.toLowerCase();
      row.querySelector(".new-project-chat").onclick = () => newChat(item);
      row.querySelector(".close-session").onclick = () => {
        sessions = sessions.filter(other => other !== item);
        if (item === current) showList();
        else renderList();
      };
      row.querySelector('[data-conversation-action="rename"]').onclick = () => {
        const name = window.prompt("Rename sample conversation",item.title)?.trim();
        if (!name) return;
        item.title = name;
        if (item === current) chat("#chat-title").textContent = name;
        renderList();
      };
      rows.append(row);
    }
    side("#sharing-inbox").disabled = !sessions.length;
    side("#open-session-count").textContent = visible.length;
    side("#sessions-status").textContent = visible.length ? "" : "No matching conversations.";
    for (const b of overview.querySelectorAll("[data-filter]")) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
  }
  function showList() {
    if (history.state?.tourChat) history.replaceState(null, "");
    current = null;
    frame.hidden = true;
    side("#conversation-pane").hidden = true;
    side("#conversation-divider").hidden = true;
    delete overview.body.dataset.conversation;
    renderList();
    overview.scrollingElement.scrollTop = 0;
    side("#portal-overview").scrollTop = 0;
    hint.innerHTML = initialHint;
  }
  function renderChat() {
    if (frame.hidden) {
      if (!wide.matches && !history.state?.tourChat) history.pushState({tourChat:true}, "");
      overview.scrollingElement.scrollTop = 0;
      mode = "GUI";
    }
    frame.hidden = side("#conversation-pane").hidden = side("#conversation-divider").hidden = false;
    overview.body.dataset.conversation = conversation.body.dataset.chatView = mode.toLowerCase();
    chat("#chat-title").textContent = current.title;
    chat("#chat-project-name").textContent = current.project;
    label(chat("#session-fields .project"),current.project);
    label(chat("#session-fields .host"),current.host,current.host);
    for (const link of conversation.querySelectorAll(".view-switch a")) {
      if (link.textContent === mode) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    const terminal = chat("#terminal-pane");
    terminal.hidden = mode === "GUI";
    terminal.textContent = "~/"+current.path+"\n\n";
    messages.replaceChildren();
    const turns = [current.opening, current.question && current].filter(Boolean);
    for (const turn of [...turns,...(current.replies || [])]) {
      terminal.textContent += "› "+(turn.author ? turn.author + ": " : "")+turn.question+"\n\n"+turn.finding+"\n"+(turn.command || "")+"\n"+(turn.check || "")+"\n\n";
      for (const [i,text] of [turn.question,turn.finding].entries()) {
        const article = pair[i].cloneNode(true);
        if (!i && turn.author) {
          article.classList.add("teammate");
          article.querySelector("h2").lastChild.textContent = turn.author;
        }
        const paragraph = article.querySelector("p");
        paragraph.textContent = text;
        if (i && turn.check) {
          const result = conversation.createElement("p");
          result.textContent = turn.check;
          paragraph.after(result);
        }
        article.querySelector("time").textContent = turn === current.opening ? (i ? "5 min ago" : "6 min ago")
          : turn === current ? (i ? "3 min ago" : "4 min ago") : "now";
        messages.append(article);
      }
    }
    terminal.textContent += "›";
    chat("#chat-status").textContent = current.shared ? "Sam joined the conversation" : messages.childElementCount ? "Worked for 12s" : "Ready in " + current.path;
    prompt.value = current.draft || "";
    chat(".send").disabled = !prompt.value.trim();
    chat("#scroll").scrollTop = current.replies?.length ? chat("#scroll").scrollHeight : 0;
  }
  function resetFilter() {
    filter = "all";
    search.value = "";
    renderList();
  }
  function newChat(item) {
    destination = item.host;
    start({project:item.project,path:item.path,icon:item.icon,parent:item.parent},"Opened");
  }
  search.oninput = renderList;
  side("#conversationSort").onchange = renderList;
  side("#conversationSort").value = "recent";
  side("#refresh-sessions").onclick = renderList;
  for (const b of overview.querySelectorAll("[data-filter]")) b.onclick = () => {
    filter = b.dataset.filter;
    renderList();
  };
  for (const b of overview.querySelectorAll(".machine-indicator,#machine-summary")) b.onclick = () => {
    hint.textContent = b.title || "All three sample machines are online.";
  };
  for (const b of conversation.querySelectorAll(".back")) b.onclick = event => {
    event.preventDefault();
    showList();
  };
  chat("#project-new").onclick = () => newChat(current);
  for (const link of conversation.querySelectorAll(".view-switch a")) link.onclick = () => {
    mode = link.textContent;
    renderChat();
    hint.textContent = "Same chat, same folder. The conversation stays on the " + current.host + ".";
  };
  function bindInput(input, submit, send) {
    input.oninput = () => {
      if (input === prompt) current.draft = input.value;
      submit.disabled = !input.value.trim();
    };
    input.onkeydown = event => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!submit.disabled) submit.click();
      }
    };
    submit.onclick = event => {
      event.preventDefault();
      send(input.value.trim());
      input.oninput();
    };
  }
  bindInput(prompt, chat(".send"), question => {
    (current.replies ||= []).push({question, finding:current.check || "This sample chat is ready in " + current.path + "."});
    current.draft = "";
    renderChat();
  });
  const resetTime = new Date(Date.now()+86400000);
  chat(".weekly-reset time").textContent = "(" + resetTime.toLocaleString(undefined,{month:"numeric",day:"numeric",hour:"numeric",minute:"2-digit"}) + ")";
  function categoryPicker(creating) {
    const select = element("select");
    select.id = "sample-category";
    select.setAttribute("aria-label", creating ? "Project location" : "Filter by category");
    select.add(new Option(creating ? "Workspace root" : "All categories", ""));
    const names = new Set(projects.map(p => p.category).filter(Boolean));
    if (creating) for (const name of ["Tools", "Home", "Personal"]) names.add(name);
    for (const name of names) select.add(new Option(name, name));
    select.value = category;
    select.addEventListener("change", () => {
      category = select.value;
      if (!creating) {
        renderOptions();
        get("sample-category").focus();
      }
    });
    return select;
  }
  function renderOptions() {
    const out = get("options");
    const confirm = get("confirm");
    out.replaceChildren();
    confirm.hidden = action === "new";
    if (action === "share") {
      confirm.textContent = "Simulate collaborator joining";
      confirm.disabled = false;
      out.append(element("b", "chosen-path", current.title));
      out.append(element("p", "", "In NAH, send a private invite to a collaborator. They can see the full chat and prompt the same agent alongside you."));
      out.append(element("p", "", "In this demo, your collaborator is Sam."));
      return;
    }
    if (action === "move") {
      confirm.textContent = "Move";
      confirm.disabled = !destination;
      out.append(element("b", "chosen-path", current.path));
      let message = "Choose a destination. The project folder stays the same.";
      if (destination) {
        message = checkouts[destination].has(repository(current))
          ? "This checkout already exists. It keeps its branch and local edits."
          : "NAH will clone " + repository(current) + " on the " + destination + " first, then open the same folder.";
      }
      out.append(element("p", "", message), element("p", "", "Push any file changes first. Running terminals stay behind."));
      return;
    }
    if (action === "create") {
      confirm.textContent = "Create";
      confirm.disabled = false;
      const label = element("label", "folder-label", "Example project name");
      const input = element("input");
      input.id = "new-folder";
      input.type = "text";
      input.value = "Notes";
      input.autocomplete = "off";
      input.maxLength = 18;
      label.append(input);
      const note = element("p");
      note.setAttribute("role", "status");
      function validate() {
        const name = input.value.trim();
        const taken = projects.some(p => p.project.toLowerCase() === name.toLowerCase());
        const valid = /^[a-z0-9][a-z0-9_-]*$/i.test(name);
        confirm.disabled = taken || !valid;
        note.textContent = taken ? "That project is already listed." : !valid
          ? "Use a short name with letters, digits, hyphens or underscores."
          : "This creates a sample project in this tab only.";
      }
      input.addEventListener("input", validate);
      input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.isComposing) confirm.click();
      });
      out.append(categoryPicker(true), label, note);
      validate();
      return;
    }
    const add = button("+ New project", () => {
      action = "create";
      get("panel-title").textContent = "New project";
      renderOptions();
      get("new-folder").select();
    });
    out.append(add, categoryPicker(false));
    for (const local of [true, false]) {
      const subset = projects.filter(p => (!category || p.category === category)
        && checkouts[destination].has(repository(p)) === local);
      if (!subset.length) continue;
      out.append(element("b", "picker-label", local ? "Local folders" : "Clone from GitLab"));
      for (const item of subset) {
        const open = button("", () => start(item, local ? "Opened" : "Cloned"));
        open.append(projectLabel({...item,host:destination}));
        if (item.parent) open.append(element("small", "", item.parent));
        open.append(element("span", "", "›"));
        out.append(open);
      }
    }
  }
  function present(kind, trigger) {
    opener = actions.contains(trigger) ? actions.querySelector("summary") : trigger;
    action = kind;
    category = "";
    const move = kind === "move";
    const sharing = kind === "share";
    destination = move ? null : "NAS";
    const choices = sharing ? [] : Object.keys(hosts).filter(name => !move || name !== current.host);
    get("destinations").hidden = sharing;
    get("panel-title").textContent = sharing ? "Share with a collaborator" : move ? "Move conversation" : "Choose a project folder";
    chooseHost(get("destinations"), choices, destination, name => {
      destination = name;
      if (action === "create") {
        get("new-folder").focus();
        return;
      }
      renderOptions();
    });
    renderOptions();
    curtain.hidden = false;
    workspace.inert = true;
    (get("destinations").firstElementChild || get("cancel")).focus({preventScroll:true});
  }
  function dismiss() {
    curtain.hidden = true;
    workspace.inert = false;
    opener?.focus({preventScroll:true});
  }
  function finish(message) {
    checkouts[destination].add(repository(current));
    if (!curtain.hidden) dismiss();
    renderChat();
    resetFilter();
    hint.textContent = message;
  }
  function start(item, verb) {
    current = {...item, host: destination, title: "New chat"};
    sessions.unshift(current);
    finish(verb + " " + repository(item) + " on the " + destination + ". The new chat starts in " + item.path + ".");
  }
  get("confirm").addEventListener("click", () => {
    if (action === "share") {
      current.shared = true;
      mode = "GUI";
      dismiss();
      renderChat();
      hint.textContent = "Sam joined this live chat in the demo. You can both prompt the agent on the " + current.host + ".";
    } else if (action === "create") {
      const project = get("new-folder").value.trim();
      const item = {project, category, path:category ? category + "/" + project : project, icon:"folder"};
      projects.push(item);
      start(item, "Created");
    } else if (action === "move" && destination) {
      const cloned = !checkouts[destination].has(repository(current));
      const old = current.host;
      current.host = destination;
      finish("Moved from " + old + " to " + destination + ". " + (cloned ? "Cloned the repository first. " : "") + "Same folder and verified chat history.");
    }
  });
  side("#sharing-inbox").onclick = e => {
    if (!current) select(sessions[0]);
    present("share", e.currentTarget);
  };
  side("#launch-toggle").addEventListener("click", e => present("new", e.currentTarget));
  chat("#move-chat").addEventListener("click", e => present("move", e.currentTarget));
  chat("#share-chat").addEventListener("click", e => present("share", e.currentTarget));
  get("cancel").addEventListener("click", dismiss);
  curtain.addEventListener("click", e => { if (e.target === curtain) dismiss(); });
  dialog.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      e.preventDefault();
      dismiss();
    }
    if (e.key === "Tab") {
      const items = [...dialog.querySelectorAll("button:not(:disabled):not([hidden]),input,select")];
      const first = items[0], last = items.at(-1);
      if ((e.shiftKey && e.target === first) || (!e.shiftKey && e.target === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
  });
  bindInput(taskInput, side("#dispatch-send"), description => {
    const match = examples.find(item => item.keywords.test(description));
    if (!match) {
      hint.textContent = "Try a sample task about the CSV export, app icon, or print layout.";
      taskInput.focus();
      return;
    }
    current = {...match, question: description, author: undefined, opening: undefined};
    sessions.unshift(current);
    mode = "GUI";
    taskInput.value = "";
    renderChat();
    resetFilter();
    hint.textContent = "NAH matched this task to " + match.path + " on the " + match.host + " in this demo.";
  });
  function reset() {
    if (!curtain.hidden) dismiss();
    projects = examples.map(({project,icon,category}) => ({project,icon,category,path:project}));
    projects.splice(1, 0, {project:"reports", parent:"Orders", path:"Orders/reports",
      category:"Applications", icon:"orders"});
    sessions = examples.map(item => ({...item}));
    checkouts = {PC:new Set(["Press"]), Mac:new Set(["Studio","Orders"]), NAS:new Set(["Orders"])};
    current = null;
    taskInput.value = "";
    mode = "GUI";
    actions.open = false;
    side("#conversation-order").open = false;
    side("#conversationSort").value = "recent";
    taskInput.oninput();
    filter = "all";
    search.value = "";
    select(sessions[0]);
    side("#portal-overview").scrollTop = 0;
  }
  window.addEventListener("popstate", () => {
    if (!wide.matches && current && !history.state?.tourChat) {
      if (!curtain.hidden) dismiss();
      showList();
    }
  });
  document.querySelector("#try-terminal").addEventListener("click", event => {
    if (!wide.matches) {
      event.preventDefault();
      history.pushState({tourChat:true}, "", "#walkthrough");
      view.scrollIntoView();
    }
    reset();
  });
  get("reset-demo").addEventListener("click", reset);
  reset();
})();
