async function activeNotification() {

    const permission = await Notification.requestPermission()

    if (permission !== "granted") {
        alert("Notification permission denied. You won't receive notifications.");
        return
    }

    const registration = await navigator.serviceWorker.ready
    let subscription = await registration.pushManager.getSubscription()

    if (!subscription){
        subscription = await registration.pushManager.subscribe(
            {
                userVisibleOnly:true,
                applicationServerKey: 'BEv63Bb81MwevDVvNCTVQ_nopxgJBGz73PSBNtrm2WSMtr_DG8T1dR2V5HGuJjFr8CdAn_TeI-yqMSb1GQNBQyM'
            }
        );
    }

    await fetch('/subscribe', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(subscription)
    })


}



async function addRecord() {
    const res = await fetch(`/records`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            type: document.getElementById("type").value,
            title: document.getElementById("title").value,
            amount: document.getElementById("amount").value
        })
    });

    const data = await res.json()
    if (data.offline){
        alert('Record added offline. It will be synced when you are back online.');
    }

    // بعد از اضافه کردن رکورد، summary و لیست رکوردها رو لود کن
    loadSummary();
    loadRecords();

    // پاک کردن input ها
    document.getElementById("title").value = "";
    document.getElementById("amount").value = "";
}

// summary
async function loadSummary() {
    const res = await fetch(`/summary`);
    const data = await res.json();

    document.getElementById("summary").innerHTML = `
    Income: ${data.income}<br>
    Expense: ${data.expense}<br>
    Balance: ${data.balance}
  `;
}

// رکوردها
async function loadRecords() {
    const res = await fetch(`/records`);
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
        const response = await fetch(`/records/${recordId}`, {
            method: 'DELETE',
            body: JSON.stringify({  }),
        });

        const data = await response.json()
        if (data.offline){
            alert('Record added offline. It will be synced when you are back online.');
        }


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


const installBtn = document.querySelector("#install-btn");
installBtn.style.display = 'none';
var installPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()

    installPrompt = e
    installBtn.style.display = 'block'

})
window.addEventListener('appinstalled',()=>{
    installBtn.style.display = 'none'
    installPrompt = null
})

installBtn.addEventListener('click', async ()=>{
    await installPrompt.prompt()
})
