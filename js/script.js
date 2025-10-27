// === RELOJ DIGITAL ===
function actualizarReloj() {
    const ahora = new Date();
    const opciones = { hour: '2-digit', minute: '2-digit', hour12: false };
    const hora = ahora.toLocaleTimeString('es-PE', opciones);
    const reloj = document.getElementById('reloj');
    if (reloj) reloj.textContent = hora;
}

// === DATOS GLOBALES ===
let horariosData = null;

// === CARGA DE DATA.JSON ===
async function cargarDatos() {
    if (!horariosData) {
        try {
            const response = await fetch('../data.json');
            horariosData = await response.json();
        } catch (error) {
            console.error('Error cargando data.json:', error);
        }
    }
    return horariosData;
}

// === VISTA: UBICAR DOCENTE ===
async function cargarYFiltrarClasesActuales() {
    const data = await cargarDatos();
    if (!data) return;

    const ahora = new Date();
    const diaSemana = ahora.toLocaleString('es-PE', { weekday: 'long' });
    const horaActual = ahora.toTimeString().slice(0, 5);

    const esLunesMiercolesViernes = ['lunes', 'miércoles', 'viernes'].includes(diaSemana.toLowerCase());
    const clave = esLunesMiercolesViernes ? 'lunes_miercoles_viernes' : 'martes_jueves';

    const clases = (data[clave] || []).filter(item => {
        const diaCorrecto = item.dia.toLowerCase() === diaSemana.toLowerCase();
        const enCurso = horaActual >= item.hora_inicio && horaActual < item.hora_fin;
        const esClase = item.curso !== 'RECESO' && item.curso !== 'ALMUERZO' && item.docente !== '';
        return diaCorrecto && enCurso && esClase;
    });

    const tbody = document.getElementById('tabla-ubicacion');
    const noClases = document.getElementById('no-clases');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (clases.length === 0) {
        noClases?.classList.remove('d-none');
        return;
    }
    noClases?.classList.add('d-none');

    clases.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
      <td><strong>${item.grado}${item.seccion}</strong></td>
      <td>${item.docente}</td>
      <td>${item.hora_inicio} - ${item.hora_fin}</td>
    `;
        tbody.appendChild(row);
    });
}

// === VISTA: POR CURSO ===
async function cargarVistaPorCurso() {
    const data = await cargarDatos();
    if (!data) return;

    const selectCurso = document.getElementById('select-curso');
    const selectDia = document.getElementById('select-dia');
    const tabla = document.getElementById('tabla-cursos');
    const tbody = tabla?.querySelector('tbody');
    const sinResultados = document.getElementById('sin-resultados');

    if (!selectCurso || !selectDia || !tbody) return;

    const cursosSet = new Set();
    Object.values(data).flat().forEach(item => {
        if (item.curso && item.curso !== 'RECESO' && item.curso !== 'ALMUERZO') {
            cursosSet.add(item.curso);
        }
    });

    selectCurso.innerHTML = '<option value="">Seleccionar curso...</option>';
    [...cursosSet].sort().forEach(curso => {
        const option = document.createElement('option');
        option.value = curso;
        option.textContent = curso;
        selectCurso.appendChild(option);
    });

    function filtrar() {
        const curso = selectCurso.value;
        const dia = selectDia.value;

        if (!curso || !dia) {
            tabla.classList.add('d-none');
            sinResultados.classList.remove('d-none');
            return;
        }

        const esLunesMiercolesViernes = ['Lunes', 'Miércoles', 'Viernes'].includes(dia);
        const clave = esLunesMiercolesViernes ? 'lunes_miercoles_viernes' : 'martes_jueves';

        const resultados = (data[clave] || []).filter(item =>
            item.curso === curso &&
            item.dia === dia &&
            item.curso !== 'RECESO' &&
            item.curso !== 'ALMUERZO'
        );

        tbody.innerHTML = '';
        if (resultados.length === 0) {
            tabla.classList.add('d-none');
            sinResultados.textContent = `No hay horarios para "${curso}" el ${dia}.`;
            sinResultados.classList.remove('d-none');
            return;
        }

        sinResultados.classList.add('d-none');
        tabla.classList.remove('d-none');

        resultados.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
        <td><strong>${item.grado}${item.seccion}</strong></td>
        <td>${item.docente || '—'}</td>
        <td>${item.hora_inicio} - ${item.hora_fin}</td>
        <td>${item.salon}</td>
      `;
            tbody.appendChild(row);
        });
    }

    selectCurso.addEventListener('change', filtrar);
    selectDia.addEventListener('change', filtrar);
}

// === VISTA: POR DOCENTE ===
async function cargarVistaPorDocente() {
    const data = await cargarDatos();
    if (!data) return;

    const selectDocente = document.getElementById('select-docente');
    const tabla = document.getElementById('tabla-docente');
    const tbody = tabla?.querySelector('tbody');
    const sinResultados = document.getElementById('sin-resultados');

    if (!selectDocente || !tbody) return;

    // Extraer docentes únicos
    const docentesSet = new Set();
    Object.values(data).flat().forEach(item => {
        if (item.docente && item.docente.trim() !== '' &&
            item.curso !== 'RECESO' && item.curso !== 'ALMUERZO') {
            docentesSet.add(item.docente.trim());
        }
    });

    // Llenar dropdown
    selectDocente.innerHTML = '<option value="">Seleccionar docente...</option>';
    [...docentesSet].sort().forEach(docente => {
        const option = document.createElement('option');
        option.value = docente;
        option.textContent = docente;
        selectDocente.appendChild(option);
    });

    // Función de filtrado
    function filtrar() {
        const docente = selectDocente.value;
        if (!docente) {
            tabla.classList.add('d-none');
            sinResultados.classList.remove('d-none');
            return;
        }

        // Buscar en ambos bloques
        const todos = [
            ...(data['lunes_miercoles_viernes'] || []),
            ...(data['martes_jueves'] || [])
        ];

        const horarios = todos.filter(item =>
            item.docente === docente &&
            item.curso !== 'RECESO' &&
            item.curso !== 'ALMUERZO'
        );

        tbody.innerHTML = '';
        if (horarios.length === 0) {
            tabla.classList.add('d-none');
            sinResultados.textContent = `No se encontraron clases para ${docente}.`;
            sinResultados.classList.remove('d-none');
            return;
        }

        sinResultados.classList.add('d-none');
        tabla.classList.remove('d-none');

        horarios.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
        <td><strong>${item.grado}${item.seccion}</strong></td>
        <td>${item.curso}</td>
        <td>${item.dia}</td>
        <td>${item.hora_inicio} - ${item.hora_fin}</td>
        <td>${item.salon}</td>
      `;
            tbody.appendChild(row);
        });
    }

    selectDocente.addEventListener('change', filtrar);
}

// === INICIALIZACIÓN ===
document.addEventListener('DOMContentLoaded', () => {
    actualizarReloj();
    setInterval(actualizarReloj, 1000);

    const path = window.location.pathname.split('/').pop();

    if (path === 'ubicar-docente.html') {
        cargarYFiltrarClasesActuales();
        setInterval(cargarYFiltrarClasesActuales, 30000);
    } else if (path === 'por-curso.html') {
        cargarVistaPorCurso();
    } else if (path === 'por-docente.html') {
        cargarVistaPorDocente();
    }
});