document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('vote.html')) {
    initVotePage();
  } else if (path.includes('graph.html')) {
    initGraphPage();
  }
});

async function fetchShowsAndParticipants() {
  try {
    const response = await fetch('/api/premios');
    if (!response.ok) {
      throw new Error('Failed to fetch reality shows');
    }
    return await response.json();
  } catch (error) {
    console.error(error);
    return [];
  }
}

async function initVotePage() {
  const realityShowSelect = document.getElementById('reality-show-select');
  const participantsList = document.getElementById('participants-list');
  const messageContainer = document.getElementById('message-container');

  const shows = await fetchShowsAndParticipants();

  shows.forEach(show => {
    const option = document.createElement('option');
    option.value = show._id;
    option.textContent = show.nome_reality;
    realityShowSelect.appendChild(option);
  });

  const renderSelectedShow = () => {
    const selectedShowId = realityShowSelect.value;
    const selectedShow = shows.find(s => s._id === selectedShowId);
    renderParticipants(selectedShow, participantsList, messageContainer);
  };

  realityShowSelect.addEventListener('change', renderSelectedShow);

  // Initial render
  if (shows.length > 0) {
    renderSelectedShow();
  }
}

function renderParticipants(show, listElement, messageContainer) {
  listElement.innerHTML = '';
  if (!show || !show.participantes) return;

  show.participantes.forEach(participant => {
    const p = document.createElement('p');
    p.textContent = participant.nome_participante;
    const voteButton = document.createElement('button');
    voteButton.textContent = 'Vote';
    voteButton.onclick = () => vote(show._id, participant._id, messageContainer);
    p.appendChild(voteButton);
    listElement.appendChild(p);
  });
}

async function vote(realityId, participantId, messageContainer) {
  try {
    const response = await fetch(`/api/votar/${realityId}/${participantId}`, { method: 'POST' });
    const result = await response.json();
    showMessage(result.message, response.ok ? 'success' : 'error', messageContainer);
  } catch (error) {
    showMessage('An error occurred while voting.', 'error', messageContainer);
  }
}

function showMessage(message, type, container) {
  container.innerHTML = '';
  const messageElement = document.createElement('div');
  messageElement.className = `message ${type}`;
  messageElement.textContent = message;
  container.appendChild(messageElement);
  setTimeout(() => container.innerHTML = '', 3000);
}

async function initGraphPage() {
  const realityShowSelect = document.getElementById('graph-reality-show-select');
  
  const shows = await fetchShowsAndParticipants();

  shows.forEach(show => {
    const option = document.createElement('option');
    option.value = show._id;
    option.textContent = show.nome_reality;
    realityShowSelect.appendChild(option);
  });

  const renderSelectedGraph = () => {
    renderGraph(realityShowSelect.value);
  };

  realityShowSelect.addEventListener('change', renderSelectedGraph);

  // Initial render
  if (shows.length > 0) {
    renderSelectedGraph();
  }
}

async function renderGraph(realityId) {
  if (!realityId) {
    d3.select('#chart').selectAll('*').remove();
    return;
  }
  let data;
  try {
    const response = await fetch(`/api/votos/${realityId}`);
    if (!response.ok) throw new Error('Failed to fetch voting data');
    data = await response.json();
  } catch (error) {
    console.error(error);
    return;
  }

  const participants = data.participantes || [];
  const chartContainer = d3.select('#chart');
  chartContainer.selectAll('*').remove();

  const margin = { top: 20, right: 20, bottom: 90, left: 40 };
  const width = 600 - margin.left - margin.right;
  const height = 400 - margin.top - margin.bottom;

  const svg = chartContainer.append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scaleBand()
    .range([0, width])
    .padding(0.1)
    .domain(participants.map(d => d.nome_participante));

  const y = d3.scaleLinear()
    .range([height, 0])
    .domain([0, d3.max(participants, d => d.votos) || 10]);

  svg.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(x))
    .selectAll('text')
    .attr('transform', 'translate(-10,0)rotate(-45)')
    .style('text-anchor', 'end');

  svg.append('g').call(d3.axisLeft(y));

  svg.selectAll('.bar')
    .data(participants)
    .enter().append('rect')
    .attr('class', 'bar')
    .attr('x', d => x(d.nome_participante))
    .attr('width', x.bandwidth())
    .attr('y', d => y(d.votos))
    .attr('height', d => height - y(d.votos));
}
