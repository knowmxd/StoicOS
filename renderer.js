document.addEventListener('DOMContentLoaded', async () => {
  let calendar; // Define calendar in a broader scope

  const calendarEl = document.getElementById('calendar');
  const editor = document.getElementById('editor');
  const templateDropdown = document.getElementById('template-dropdown');
  const logDateInput = document.getElementById('log-date');
  const moodSlider = document.getElementById('mood-slider');
  const moodValue = document.getElementById('mood-value');
  const saveBtn = document.getElementById('save-btn');
  const newLogBtn = document.getElementById('new-log-btn');
  const weeklyCompilerBtn = document.querySelector('#review button');
  const reviewContent = document.getElementById('review-content');
  const navButtons = document.querySelectorAll('#nav button');
  const views = document.querySelectorAll('#app > div');

  const moodToColor = (mood) => {
    if (mood >= 7) return '#00FF41';
    if (mood >= 4) return '#FFB000';
    return '#FF0000';
  };

  const getEvents = async () => {
    try {
      const logs = await window.stoicAPI.getDailyLogs();
      return logs.map(log => {
        const { data } = matter(log.content);
        if (data.date && data.mood) {
          return {
            title: `Mood: ${data.mood}`,
            start: data.date,
            display: 'background',
            color: moodToColor(data.mood)
          };
        }
        return null;
      }).filter(Boolean);
    } catch (error) {
      console.error('Error fetching daily logs:', error);
      return [];
    }
  };

  const initializeCalendar = async () => {
    const events = await getEvents();
    calendar = new FullCalendar.Calendar(calendarEl, {
      initialView: 'dayGridMonth',
      events: events
    });
    calendar.render();
  };

  const refreshCalendar = async () => {
    const events = await getEvents();
    calendar.removeAllEvents();
    calendar.addEventSource(events);
  };

  const switchView = (viewId) => {
    views.forEach(view => {
      view.style.display = view.id === viewId ? 'block' : 'none';
    });
  };

  // --- Event Listeners and Initializers ---

  moodSlider.addEventListener('input', () => {
    moodValue.textContent = moodSlider.value;
  });

  newLogBtn.addEventListener('click', () => {
    switchView('forge');
    editor.value = '';
    logDateInput.valueAsDate = new Date();
    moodSlider.value = 5;
    moodValue.textContent = 5;
  });

  saveBtn.addEventListener('click', async () => {
    const data = {
      date: logDateInput.value,
      mood: moodSlider.value,
      content: editor.value,
    };
    await window.stoicAPI.saveLog(data);
    await refreshCalendar();
    switchView('dashboard');
  });

  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      switchView(button.dataset.view);
    });
  });

  const populateTemplates = async () => {
    const templates = await window.stoicAPI.getTemplates();
    templates.forEach(template => {
      const option = document.createElement('option');
      option.value = template.title.toLowerCase().replace(/ /g, '_');
      option.textContent = template.title;
      templateDropdown.appendChild(option);
    });
  };

  templateDropdown.addEventListener('change', async (event) => {
    const templateName = event.target.value;
    if (templateName !== 'Insert Template') {
      const template = await window.stoicAPI.getTemplate(templateName);
      editor.value += template.content;
    }
  });

  weeklyCompilerBtn.addEventListener('click', async () => {
    const weeklyLogs = await window.stoicAPI.getWeeklyLogs();
    reviewContent.innerHTML = marked.parse(weeklyLogs);
  });

  // --- Initial Setup ---
  await initializeCalendar();
  populateTemplates();
  switchView('dashboard');
  logDateInput.valueAsDate = new Date(); // Set default date
});
