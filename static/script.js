const API = "http://127.0.0.1:5000";

async function addRecord() {
    await fetch(`${API}/records`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            type: document.getElementById("type").value,
            title: document.getElementById("title").value,
            amount: document.getElementById("amount").value
        })
    });

    // بعد از اضافه کردن رکورد، summary و لیست رکوردها رو لود کن
    loadSummary();
    loadRecords();

    // پاک کردن input ها
    document.getElementById("title").value = "";
    document.getElementById("amount").value = "";
}

// summary
async function loadSummary() {
    const res = await fetch(`${API}/summary`);
    const data = await res.json();

    document.getElementById("summary").innerHTML = `
    Income: ${data.income}<br>
    Expense: ${data.expense}<br>
    Balance: ${data.balance}
  `;
}

// رکوردها
async function loadRecords() {
    const res = await fetch(`${API}/records`);
    const records = await res.json();

    const container = document.getElementById("records");
    if (records.length === 0) {
        container.innerHTML = "<i>No records yet</i>";
        return;
    }

    container.innerHTML = records.map(r => `
    <div class="record ${r.type}" data-id="${r.id}">
      <strong>${r.title}</strong>  ${ r.type == 'income' ? '+' : '-' }  ${r.amount}
      <button onclick="deleteRecord(${r.id})" class="delete-btn">Delete</button>
    </div>
  `).join("");
}

// حذف رکورد
async function deleteRecord(recordId) {
    if (!confirm('Are you sure you want to delete this record?')) {
        return;
    }

    try {
        const response = await fetch(`${API}/records/${recordId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            // Remove the record from the UI
            const recordElement = document.querySelector(`[data-id="${recordId}"]`);
            if (recordElement) {
                recordElement.remove();
            }

            // Reload summary to update the totals
            loadSummary();

            // If no records left, show a message
            const container = document.getElementById("records");
            if (container.children.length === 0) {
                container.innerHTML = "<i>No records yet</i>";
            }
        }
    } catch (error) {
        console.error('Error deleting record:', error);
    }
}

// لود اولیه
loadSummary();
loadRecords();
