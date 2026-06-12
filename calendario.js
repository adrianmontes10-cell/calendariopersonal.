const monthLabel = document.getElementById('monthLabel');
const yearLabel = document.getElementById('yearLabel');
const daysGrid = document.getElementById('daysGrid');
const prevMonth = document.getElementById('prevMonth');
const nextMonth = document.getElementById('nextMonth');
const eventModal = document.getElementById('eventModal');
const closeModal = document.getElementById('closeModal');
const eventForm = document.getElementById('eventForm');
const eventType = document.getElementById('eventType');
const eventTitle = document.getElementById('eventTitle');
const eventDate = document.getElementById('eventDate');
const eventStart = document.getElementById('eventStart');
const eventEnd = document.getElementById('eventEnd');
const eventRepeat = document.getElementById('eventRepeat');
const eventNotes = document.getElementById('eventNotes');
const deleteEventBtn = document.getElementById('deleteEventBtn');

const STORAGE_KEY = 'calendario_personal_app';
let events = loadEvents();
let activeDate = new Date();
let editingEventId = null;

function loadEvents() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

function formatMonth(date) {
  return date.toLocaleString('es-ES', { month: 'long' });
}

function formatDayLabel(date) {
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getDayEvents(date) {
  const dateString = date.toISOString().slice(0, 10);
  return events.filter(event => {
    if (event.repeat === 'none') {
      return event.date === dateString;
    }
    if (event.repeat === 'weekly') {
      return new Date(event.date).getDay() === date.getDay() && date >= new Date(event.date);
    }
    if (event.repeat === 'monthly') {
      return new Date(event.date).getDate() === date.getDate() && date >= new Date(event.date);
    }
    if (event.repeat === 'yearly') {
      const original = new Date(event.date);
      return original.getDate() === date.getDate() && original.getMonth() === date.getMonth() && date >= original;
    }
    return false;
  });
}

function formatTimeLabel(event) {
  if (event.type === 'cumpleanos' || !event.start) return '';
  if (event.end) return `${event.start} - ${event.end}`;
  return event.start;
}

function getEventTag(event) {
  const map = {
    cita: 'Cita médica',
    entrenamiento: 'Entrenamiento',
    cumpleanos: 'Cumpleaños',
    otro: 'Evento'
  };
  return map[event.type] || 'Evento';
}

function createDayCell(date, currentMonth) {
  const dayCell = document.createElement('button');
  dayCell.type = 'button';
  dayCell.className = 'day-cell';
  if (date.getMonth() !== currentMonth) dayCell.classList.add('inactive');
  dayCell.dataset.date = date.toISOString().slice(0, 10);

  const dayHeader = document.createElement('div');
  dayHeader.className = 'day-header';
  const dayNumber = document.createElement('span');
  dayNumber.className = 'day-number';
  dayNumber.textContent = date.getDate();
  const eventCount = document.createElement('span');
  eventCount.className = 'event-badge';

  const dayEvents = getDayEvents(date);
  if (dayEvents.length === 0) {
    eventCount.textContent = '0';
    eventCount.style.opacity = '0.25';
  } else {
    eventCount.textContent = dayEvents.length;
  }

  dayHeader.append(dayNumber, eventCount);
  dayCell.appendChild(dayHeader);

  if (dayEvents.length > 0) {
    const list = document.createElement('div');
    list.className = 'event-list';
    dayEvents.slice(0, 2).forEach(event => {
      const item = document.createElement('div');
      item.className = 'event-item';
      item.innerHTML = `<span class="event-type">${getEventTag(event)}</span><span>${event.title}</span><span>${formatTimeLabel(event)}</span>`;
      list.appendChild(item);
    });
    if (dayEvents.length > 2) {
      const moreLabel = document.createElement('span');
      moreLabel.className = 'event-count';
      moreLabel.textContent = `+${dayEvents.length - 2} evento(s) más`;
      list.appendChild(moreLabel);
    }
    dayCell.appendChild(list);
  }

  dayCell.addEventListener('click', () => {
    openModal(date.toISOString().slice(0, 10));
  });

  return dayCell;
}

function renderCalendar() {
  daysGrid.innerHTML = '';
  const monthStart = new Date(activeDate.getFullYear(), activeDate.getMonth(), 1);
  const monthEnd = new Date(activeDate.getFullYear(), activeDate.getMonth() + 1, 0);
  const startDay = (monthStart.getDay() + 6) % 7;
  const totalDays = monthEnd.getDate();
  const prevMonthDays = startDay;
  const totalCells = Math.ceil((prevMonthDays + totalDays) / 7) * 7;

  const firstCellDate = new Date(monthStart);
  firstCellDate.setDate(monthStart.getDate() - prevMonthDays);

  monthLabel.textContent = formatMonth(activeDate);
  yearLabel.textContent = activeDate.getFullYear();

  for (let index = 0; index < totalCells; index += 1) {
    const date = new Date(firstCellDate);
    date.setDate(firstCellDate.getDate() + index);
    daysGrid.appendChild(createDayCell(date, activeDate.getMonth()));
  }
}

function openModal(dateString, eventToEdit = null) {
  eventModal.classList.remove('hidden');
  eventDate.value = dateString;

  if (eventToEdit) {
    editingEventId = eventToEdit.id;
    eventType.value = eventToEdit.type;
    eventTitle.value = eventToEdit.title;
    eventDate.value = eventToEdit.date;
    eventStart.value = eventToEdit.start || '';
    eventEnd.value = eventToEdit.end || '';
    eventRepeat.value = eventToEdit.repeat;
    eventNotes.value = eventToEdit.notes || '';
    deleteEventBtn.classList.remove('hidden');
    document.getElementById('modalTitle').textContent = 'Editar evento';
  } else {
    editingEventId = null;
    eventType.value = 'cita';
    eventTitle.value = '';
    eventStart.value = '';
    eventEnd.value = '';
    eventRepeat.value = 'none';
    eventNotes.value = '';
    deleteEventBtn.classList.add('hidden');
    document.getElementById('modalTitle').textContent = 'Añadir evento';
  }

  updateTimeFields();
}

function closeModalPanel() {
  eventModal.classList.add('hidden');
  editingEventId = null;
}

function updateTimeFields() {
  const selectedType = eventType.value;
  const startGroup = eventStart.parentElement;
  const endGroup = eventEnd.parentElement;
  if (selectedType === 'cumpleanos') {
    startGroup.style.display = 'none';
    endGroup.style.display = 'none';
  } else {
    startGroup.style.display = 'block';
    endGroup.style.display = selectedType === 'cita' ? 'block' : 'none';
  }
}

function findEditableEvent(dateString) {
  return events.find(event => event.id === editingEventId);
}

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const payload = {
    type: eventType.value,
    title: eventTitle.value.trim(),
    date: eventDate.value,
    start: eventStart.value || null,
    end: eventEnd.value || null,
    repeat: eventRepeat.value,
    notes: eventNotes.value.trim(),
    updatedAt: new Date().toISOString()
  };

  if (!payload.title || !payload.date) return;

  if (editingEventId) {
    events = events.map(item => item.id === editingEventId ? { ...item, ...payload } : item);
  } else {
    events.push({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...payload });
  }

  saveEvents();
  renderCalendar();
  closeModalPanel();
});

deleteEventBtn.addEventListener('click', () => {
  if (!editingEventId) return;
  events = events.filter(event => event.id !== editingEventId);
  saveEvents();
  renderCalendar();
  closeModalPanel();
});

closeModal.addEventListener('click', closeModalPanel);

eventModal.querySelector('.modal-backdrop').addEventListener('click', closeModalPanel);

eventType.addEventListener('change', updateTimeFields);

eventDate.addEventListener('focus', (event) => event.target.showPicker && event.target.showPicker());

prevMonth.addEventListener('click', () => {
  activeDate = new Date(activeDate.getFullYear(), activeDate.getMonth() - 1, 1);
  renderCalendar();
});

nextMonth.addEventListener('click', () => {
  activeDate = new Date(activeDate.getFullYear(), activeDate.getMonth() + 1, 1);
  renderCalendar();
});

function attachEventEditHandlers() {
  const cells = Array.from(document.querySelectorAll('.day-cell'));
  cells.forEach(cell => {
    const date = cell.dataset.date;
    const eventsOnDay = getDayEvents(new Date(date));
    const eventItems = cell.querySelectorAll('.event-item');
    eventItems.forEach((item, index) => {
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        const selectedEvent = eventsOnDay[index];
        if (selectedEvent) openModal(date, selectedEvent);
      });
    });
  });
}

function renderCalendarWithHandlers() {
  renderCalendar();
  attachEventEditHandlers();
}

renderCalendarWithHandlers();
