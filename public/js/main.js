// public/js/main.js
document.addEventListener('DOMContentLoaded', () => {
    const API_BASE_URL = 'http://localhost:3000/api'; // La URL base de tu API

    // --- Lógica para la página de Login (index.html) ---
    const loginForm = document.getElementById('loginForm');
    const loginMessage = document.getElementById('loginMessage');

    if (loginForm) {
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value; // Aquí es el código de usuario

            if (!username || !password) {
                loginMessage.textContent = 'Por favor, ingresa tu nombre de usuario y código.';
                loginMessage.style.color = '#dc3545';
                return;
            }

            loginMessage.textContent = 'Iniciando sesión...';
            loginMessage.style.color = '#007bff';

            try {
                const response = await fetch(`${API_BASE_URL}/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ nombre_usuario: username, codigo_usuario: password }),
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem('token', data.token); // Guardar el token JWT
                    localStorage.setItem('loggedInUser', data.user.username);
                    localStorage.setItem('loggedInUserRole', data.user.role);
                    window.location.href = 'dashboard.html';
                } else {
                    loginMessage.textContent = data.message || 'Error al iniciar sesión.';
                    loginMessage.style.color = '#dc3545';
                }
            } catch (error) {
                console.error('Error de red o servidor:', error);
                loginMessage.textContent = 'Error de conexión con el servidor. Inténtalo de nuevo más tarde.';
                loginMessage.style.color = '#dc3545';
            }
        });
    }

    // --- Lógica para la página del Dashboard (dashboard.html) ---
    const searchButton = document.getElementById('searchButton');
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const searchMessage = document.getElementById('searchMessage');
    const loggedInUserSpan = document.getElementById('loggedInUser');
    const logoutButton = document.getElementById('logoutButton');
    const detailsModal = document.getElementById('detailsModal');
    const closeButton = document.querySelector('.modal .close-button');
    const modalDetails = document.getElementById('modalDetails');
    const validateButton = document.getElementById('validateButton');

    // Elementos del formulario de administración
    const adminSection = document.getElementById('adminSection');
    const personForm = document.getElementById('personForm');
    const personFormMessage = document.getElementById('personFormMessage');

    

    // Verificar usuario logueado y su rol
    if (loggedInUserSpan) {
        const user = localStorage.getItem('loggedInUser');
        const userRole = localStorage.getItem('loggedInUserRole');
        const token = localStorage.getItem('token');

        if (user && token) {
            loggedInUserSpan.textContent = `Bienvenido, ${user} (${userRole === 'administrador' ? 'Admin' : 'Consulta'})`;

            // Mostrar la sección de administración si el usuario es administrador
            if (userRole === 'administrador' && adminSection) {
                adminSection.style.display = 'block';
            }
        } else {
            // Si no hay token o usuario logueado, redirigir al login
            window.location.href = 'index.html';
        }
    }

    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            localStorage.removeItem('token'); // Limpiar el token
            localStorage.removeItem('loggedInUser');
            localStorage.removeItem('loggedInUserRole');
            window.location.href = 'index.html';
        });
    }

if (searchButton) {
        searchButton.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                performSearch();
            }
        });
    }

    async function performSearch() {
        const query = searchInput.value.trim();
        searchResults.innerHTML = '';
        searchMessage.textContent = '';

        if (query.length < 3) {
            searchMessage.textContent = 'Ingrese al menos 3 caracteres para buscar.';
            searchMessage.style.color = '#ffc107';
            return;
        }

        searchMessage.textContent = 'Buscando...';
        searchMessage.style.color = '#007bff';

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/persons/search?query=${encodeURIComponent(query)}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.ok) {
                if (data.length > 0) {
                    searchMessage.textContent = ''; // Limpiar el mensaje "Buscando..."
                    displayResults(data);
                } else {
                    searchMessage.textContent = 'No existen coincidencias.';
                    searchMessage.style.color = '#dc3545';
                    // *****************************************************************
                    // GENERAR PDF PARA BÚSQUEDA NEGATIVA AQUÍ
                    // El `null` para personId indica que no se encontró ninguna persona específica
                    await generatePdf(null, null, 'No validado', query, 'Negativo');
                    // *****************************************************************
                }
            } else {
                searchMessage.textContent = data.message || 'Error en la búsqueda.';
                searchMessage.style.color = '#dc3545';
                console.error('Error al buscar:', data.message);
                // Si hay un error, también podríamos querer generar un PDF de error
                await generatePdf(null, null, 'Error en Búsqueda', query, 'Error');

                if (response.status === 401 || response.status === 403) {
                    alert('Sesión expirada o no autorizada. Por favor, inicia sesión de nuevo.');
                    localStorage.clear();
                    window.location.href = 'index.html';
                }
            }
        } catch (error) {
            console.error('Error de red o servidor al buscar:', error);
            searchMessage.textContent = 'Error de conexión con el servidor al buscar.';
            searchMessage.style.color = '#dc3545';
            await generatePdf(null, null, 'Error de Conexión', query, 'Error');
        }
    }

    function displayResults(results) {
        searchResults.innerHTML = '';
        results.forEach(person => {
            const card = document.createElement('div');
            card.classList.add('person-card');
            card.innerHTML = `
                <div class="person-info">
                    <h3>${person.nombre}</h3>
                    <p>DUI: ${person.dui || 'N/A'}</p>
                    <p>NIT: ${person.nit || 'N/A'}</p>
                    <p>Pasaporte: ${person.pasaporte || 'N/A'}</p>
                    <p>Comentario: ${person.comentario_oficialia || 'Sin comentario'}</p>
                </div>
                <div class="person-actions">
                    <button class="view-details" data-person-id="${person.id}">Ver Detalles</button>
                </div>
            `;
            searchResults.appendChild(card);
        });

        document.querySelectorAll('.view-details').forEach(button => {
            button.addEventListener('click', async (event) => {
                const personId = event.target.dataset.personId;
                await fetchPersonDetails(personId);
            });
        });
    }

    async function fetchPersonDetails(personId) {
        // ... (Tu código actual para obtener detalles de persona) ...
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/persons/${personId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const person = await response.json();

            if (response.ok) {
                showDetailsModal(person);
            } else {
                alert(person.message || 'Error al obtener detalles de la persona.');
                if (response.status === 401 || response.status === 403) {
                    localStorage.clear();
                    window.location.href = 'index.html';
                }
            }
        } catch (error) {
            console.error('Error fetching person details:', error);
            alert('Error de conexión al obtener detalles.');
        }
    }

    function showDetailsModal(person) {
        modalDetails.innerHTML = `
            <p><strong>Nombre:</strong> ${person.nombre}</p>
            <p><strong>DUI:</strong> ${person.dui || 'N/A'}</p>
            <p><strong>NIT:</strong> ${person.nit || 'N/A'}</p>
            <p><strong>Pasaporte:</strong> ${person.pasaporte || 'N/A'}</p>
            <p><strong>Comentario de Oficialía:</strong> ${person.comentario_oficialia || 'Sin comentario'}</p>
            <p><strong>Link de Referencia:</strong> <a href="${person.link_referencia}" target="_blank">${person.link_referencia || 'N/A'}</a></p>
        `;
        detailsModal.style.display = 'flex';
        detailsModal.setAttribute('data-person-id', person.id);
        detailsModal.setAttribute('data-person-name', person.nombre);
        // Asegúrate de que estos atributos existan si los vas a usar en el PDF:
        detailsModal.setAttribute('data-person-dui', person.dui || '');
        detailsModal.setAttribute('data-person-nit', person.nit || '');
        detailsModal.setAttribute('data-person-passport', person.pasaporte || '');
        detailsModal.setAttribute('data-person-comment', person.comentario_oficialia || '');
        detailsModal.setAttribute('data-person-link', person.link_referencia || '');
    }

    // ... (Lógica para cerrar el modal) ...

    if (validateButton) {
        validateButton.addEventListener('click', async () => {
            const personId = detailsModal.getAttribute('data-person-id');
            const personName = detailsModal.getAttribute('data-person-name'); // Ya obtuvimos esto
            const validationStatus = 'Coincidencia Validada'; // Esto es para el PDF
            const searchTerm = searchInput.value.trim();

            // *****************************************************************
            // GENERAR PDF PARA BÚSQUEDA POSITIVA (VALIDADA)
            await generatePdf(personId, personName, validationStatus, searchTerm, 'Positivo');
            // *****************************************************************
            
            alert('Coincidencia validada y PDF generado.');
            detailsModal.style.display = 'none';
        });
    }

    // --- Función para generar PDF ---
    async function generatePdf(personId, personName, validationStatus, searchTerm, searchOutcome) {
        // searchOutcome será 'Positivo' o 'Negativo'
        console.log('Generando PDF con OUTCOME:', searchOutcome); // <-- AÑADE ESTA LÍNEA DE DEBUG
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/generate-pdf`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    searchTerm: searchTerm,
                    outcome: searchOutcome, // <-- Este valor se pasará al backend
                    personId: personId,
                    validationStatus: validationStatus
                }),
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'reporte_busqueda.pdf';
                if (contentDisposition && contentDisposition.indexOf('attachment') !== -1) {
                    const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                    const matches = filenameRegex.exec(contentDisposition);
                    if (matches != null && matches[1]) {
                        filename = decodeURIComponent(matches[1].replace(/['"]/g, ''));
                    }
                }
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
            } else {
                const errorData = await response.json();
                alert(`Error al generar PDF: ${errorData.message || 'Error desconocido'}`);
                if (response.status === 401 || response.status === 403) {
                    localStorage.clear();
                    window.location.href = 'index.html';
                }
            }
        } catch (error) {
            console.error('Error de red o servidor al generar PDF:', error);
            alert('Error de conexión al generar el reporte PDF.');
        }
    }
    // --- Lógica para el formulario de administración (personForm) ---
    if (personForm) {
        personForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const personData = {
                nombre: document.getElementById('personName').value,
                dui: document.getElementById('personDui').value || null,
                nit: document.getElementById('personNit').value || null,
                pasaporte: document.getElementById('personPassport').value || null,
                comentario_oficialia: document.getElementById('personComment').value,
                link_referencia: document.getElementById('personLink').value || null
            };

            if (!personData.nombre || !personData.comentario_oficialia) {
                personFormMessage.textContent = 'Nombre y comentario de oficialía son obligatorios.';
                personFormMessage.style.color = '#dc3545';
                return;
            }

            personFormMessage.textContent = 'Guardando persona...';
            personFormMessage.style.color = '#007bff';

            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/persons`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` // Incluir el token JWT
                    },
                    body: JSON.stringify(personData),
                });

                const data = await response.json();

                if (response.ok) {
                    personForm.reset();
                    personFormMessage.textContent = 'Persona guardada exitosamente.';
                    personFormMessage.style.color = '#28a745';
                } else {
                    personFormMessage.textContent = data.message || 'Error al guardar la persona.';
                    personFormMessage.style.color = '#dc3545';
                    console.error('Error al guardar:', data.message);

                    // Si el error es 401 (no autorizado), redirigir al login
                    if (response.status === 401 || response.status === 403) {
                        alert('Sesión expirada o no autorizada. Por favor, inicia sesión de nuevo.');
                        localStorage.clear();
                        window.location.href = 'index.html';
                    }
                }
            } catch (error) {
                console.error('Error de red o servidor al guardar persona:', error);
                personFormMessage.textContent = 'Error de conexión con el servidor al guardar.';
                personFormMessage.style.color = '#dc3545';
            }
        });
    }
});