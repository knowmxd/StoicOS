document.addEventListener('DOMContentLoaded', async () => {
  const calendarEl = document.getElementById('calendar');

  const moodToColor = (mood) => {
    if (mood >= 7) return '#00FF41'; // Green for good
    if (mood >= 4) return '#FFB000'; // Orange for neutral
    return '#FF0000'; // Red for bad (assuming mood < 4 is bad)
  };

  const getEvents = async () => {
    try {
      const logs = await window.stoicAPI.getDailyLogs();
      return logs.map(log => {
        const { data } = matter(log.content); // `matter` is from the CDN script
        if (data.date && data.mood) {
          return {
            title: `Mood: ${data.mood}`,
            start: data.date,
            display: 'background',
            color: moodToColor(data.mood)
          };
        }
        return null;
      }).filter(Boolean); // Filter out any null entries
    } catch (error) {
      console.error('Error fetching daily logs:', error);
      return [];
    }
  };

  const events = await getEvents();

  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    events: events
  });

  calendar.render();

  // --- Forge Functionality ---
  const editor = document.getElementById('editor');
  const templateDropdown = document.getElementById('template-dropdown');

  const populateTemplates = async () => {
    const templates = await window.stoicAPI.getTemplates();
    templates.forEach(template => {
      const option = document.createElement('option');
      option.value = template.title.toLowerCase().replace(/ /g, '_');
      option.textContent = template.title;
      templateDropdown.appendChild(option);
    });
  };

  const sundayProtocol = async () => {
    const today = new Date();
    if (today.getDay() === 0) { // Sunday
      const weeklyReview = await window.stoicAPI.getTemplate('weekly_review');
      editor.value = weeklyReview.content;
    }
  };

  templateDropdown.addEventListener('change', async (event) => {
    const templateName = event.target.value;
    if (templateName !== 'Insert Template') {
      const template = await window.stoicAPI.getTemplate(templateName);
      editor.value += template.content;
    }
  });

  populateTemplates();
  sundayProtocol();

  // --- Navigation ---
  const navButtons = document.querySelectorAll('#nav button');
  const views = document.querySelectorAll('#app > div');

  const switchView = (viewId) => {
    views.forEach(view => {
      view.style.display = view.id === viewId ? 'block' : 'none';
    });
  };

  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      switchView(button.dataset.view);
    });
  });

  // --- Review Console Functionality ---
  const weeklyCompilerBtn = document.querySelector('#review button');
  const reviewContent = document.getElementById('review-content');

  weeklyCompilerBtn.addEventListener('click', async () => {
    const weeklyLogs = await window.stoicAPI.getWeeklyLogs();
    reviewContent.innerHTML = marked.parse(weeklyLogs);
  });

  // Initialize the view
  switchView('dashboard');
});
