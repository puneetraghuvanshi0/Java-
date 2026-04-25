const API_URL = '/api';

let employees = [];
let appraisals = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchData();
    setupEventListeners();
});

async function fetchData() {
    try {
        const empRes = await fetch(`${API_URL}/employees`);
        employees = await empRes.json();

        const appRes = await fetch(`${API_URL}/appraisals`);
        appraisals = await appRes.json();

        updateDashboard();
        renderEmployeesTable();
    } catch (e) {
        showToast('Error connecting to the server.', true);
        console.error(e);
    }
}

function updateDashboard() {
    document.getElementById('total-employees').innerText = employees.length;
    document.getElementById('total-appraisals').innerText = appraisals.length;

    let avg = 0;
    if (appraisals.length > 0) {
        const sum = appraisals.reduce((acc, curr) => acc + curr.rating, 0);
        avg = (sum / appraisals.length).toFixed(1);
    }
    document.getElementById('avg-rating').innerText = avg;
}

function renderEmployeesTable() {
    const list = document.getElementById('employees-list');
    list.innerHTML = '';

    if (employees.length === 0) {
        list.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 30px;">No employees found. Add one to get started!</td></tr>';
        return;
    }

    employees.forEach(emp => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong style="color: #fff;">${emp.name}</strong></td>
            <td><a href="mailto:${emp.email}" style="color: var(--primary-color); text-decoration: none; font-size: 0.9rem;">${emp.email || 'N/A'}</a></td>
            <td>${emp.title}</td>
            <td><span style="background: rgba(255,255,255,0.1); padding: 4px 10px; border-radius: 12px; font-size: 0.8rem;">${emp.department}</span></td>
            <td class="actions-cell">
                <button class="action-btn" onclick="showAddAppraisalModal('${emp.id}', '${emp.name}')" title="Evaluate"><i class="fa-solid fa-plus"></i> Evaluate</button>
                <button class="action-btn" style="background: rgba(139, 92, 246, 0.15); color: #c4b5fd; border-color: transparent;" onclick="viewAppraisals('${emp.id}', '${emp.name}')" title="History"><i class="fa-solid fa-list"></i> History</button>
            </td>
        `;
        list.appendChild(tr);
    });
}

function showAddEmployeeModal() {
    const modal = document.getElementById('add-employee-modal');
    modal.style.display = 'flex';
    // Small timeout to allow display:flex to apply before removing hidden for transition
    setTimeout(() => modal.classList.remove('hidden'), 10);
    document.getElementById('emp-name').focus();
}

function showAddAppraisalModal(empId, empName) {
    document.getElementById('appraisal-emp-id').value = empId;
    document.getElementById('appraisal-emp-name').innerText = empName;
    const modal = document.getElementById('add-appraisal-modal');
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.remove('hidden'), 10);
    document.getElementById('app-period').focus();
}

async function viewAppraisals(empId, empName) {
    document.getElementById('view-appraisal-emp-name').innerText = empName;
    const list = document.getElementById('emp-appraisals-list');
    list.innerHTML = '<div style="text-align: center; padding: 40px;"><i class="fa-solid fa-spinner fa-spin fa-2x" style="color: var(--primary-color);"></i></div>';

    const modal = document.getElementById('view-appraisals-modal');
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.remove('hidden'), 10);

    try {
        const res = await fetch(`${API_URL}/employees/${empId}/appraisals`);
        const apps = await res.json();

        if (apps.length === 0) {
            list.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-muted);"><i class="fa-solid fa-folder-open fa-3x" style="margin-bottom: 16px; opacity: 0.5;"></i><p>No appraisal records found for this employee.</p></div>';
            return;
        }

        list.innerHTML = '';
        // sort by date descending (assuming dummy data has iso date strings)
        apps.sort((a, b) => new Date(b.date) - new Date(a.date));

        apps.forEach(app => {
            const stars = '★'.repeat(app.rating) + '☆'.repeat(5 - app.rating);
            list.innerHTML += `
                <div class="appraisal-card">
                    <div class="appraisal-header">
                        <strong style="color: #fff;">${app.reviewPeriod} Evaluation <span style="font-size:0.7rem; background: var(--success); padding: 2px 6px; border-radius: 4px; margin-left: 8px;">${app.status || 'COMPLETED'}</span></strong>
                        <span class="stars">${stars}</span>
                    </div>
                    <div style="font-size: 0.85rem; color: #60a5fa; margin-bottom: 12px; font-weight: 500;">Recorded on ${app.date}</div>
                    <p style="line-height: 1.5; color: #e2e8f0;">${app.feedback}</p>
                </div>
            `;
        });
    } catch (e) {
        list.innerHTML = '<p style="color: var(--danger);">Failed to load records.</p>';
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add('hidden');
    setTimeout(() => {
        modal.style.display = 'none';
        if (id === 'add-employee-modal') document.getElementById('add-employee-form').reset();
        if (id === 'add-appraisal-modal') document.getElementById('add-appraisal-form').reset();
    }, 300);
}

function setupEventListeners() {
    document.getElementById('add-employee-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        const originalText = btn.innerText;
        btn.innerText = 'Saving...';
        btn.disabled = true;

        const emp = {
            name: document.getElementById('emp-name').value,
            email: document.getElementById('emp-email').value,
            title: document.getElementById('emp-title').value,
            department: document.getElementById('emp-dept').value
        };

        try {
            const res = await fetch(`${API_URL}/employees`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(emp)
            });
            if (res.ok) {
                closeModal('add-employee-modal');
                showToast('<i class="fa-solid fa-circle-check"></i> Employee added successfully!');
                fetchData();
            } else {
                throw new Error('Server returned error');
            }
        } catch (e) {
            showToast('<i class="fa-solid fa-circle-exclamation"></i> Error adding employee', true);
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });

    document.getElementById('add-appraisal-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        const originalText = btn.innerText;
        btn.innerText = 'Submitting...';
        btn.disabled = true;

        const app = {
            employeeId: document.getElementById('appraisal-emp-id').value,
            reviewPeriod: document.getElementById('app-period').value,
            rating: parseInt(document.getElementById('app-rating').value),
            feedback: document.getElementById('app-feedback').value
        };

        try {
            const res = await fetch(`${API_URL}/appraisals`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(app)
            });
            if (res.ok) {
                closeModal('add-appraisal-modal');
                showToast('<i class="fa-solid fa-star"></i> Appraisal recorded!');
                fetchData();
            } else {
                throw new Error('Server returned error');
            }
        } catch (e) {
            showToast('<i class="fa-solid fa-circle-exclamation"></i> Error submitting appraisal', true);
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });
}

function showToast(html, isError = false) {
    const toast = document.getElementById('toast');
    toast.innerHTML = html;
    toast.style.background = isError ? 'var(--danger)' : 'var(--success)';
    toast.style.border = `1px solid ${isError ? '#f87171' : '#34d399'}`;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 4000);
}
