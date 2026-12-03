const classDetails = {
  Bharatanatyam: {
    instructor: "Ms. Ananya",
    day: "Saturday and Sunday",
    time: "10:00 AM – 11:00 AM",
    mode: "Online / Offline",
    meetingUrl: ""
  },

  Craft: {
    instructor: "Ms. Kavya",
    day: "Sunday",
    time: "3:00 PM – 4:00 PM",
    mode: "Offline",
    meetingUrl: ""
  },

  Singing: {
    instructor: "Ms. Shreya",
    day: "Saturday",
    time: "5:00 PM – 6:00 PM",
    mode: "Online",
    meetingUrl: ""
  }
};

const params = new URLSearchParams(window.location.search);
const className = params.get("class") || "";
const selectedClass = classDetails[className];

const getElement = id => document.getElementById(id);

const message = getElement("videoMessage");
const cameraPreview = getElement("cameraPreview");
const videoPlaceholder = getElement("videoPlaceholder");

let cameraStream = null;

function showMessage(text) {
  message.textContent = text;
}

if (selectedClass) {
  getElement("classTitle").textContent = className + " Class";
  getElement("classInfo").textContent =
    "Welcome to your " + className + " learning session.";

  getElement("teacherName").textContent = selectedClass.instructor;
  getElement("teacherInfo").textContent = selectedClass.instructor;
  getElement("dayInfo").textContent = selectedClass.day;
  getElement("timeInfo").textContent = selectedClass.time;
  getElement("modeInfo").textContent = selectedClass.mode;
} else {
  getElement("classTitle").textContent = "Class Not Selected";
  getElement("classInfo").textContent =
    "Please return to Classes and select a class to continue.";

  getElement("meetingButton").disabled = true;
  getElement("cameraButton").disabled = true;
  getElement("micButton").disabled = true;
}

getElement("meetingButton").addEventListener("click", () => {
  if (!selectedClass) {
    showMessage("Please select a class first.");
    return;
  }

  if (selectedClass.mode === "Offline") {
    showMessage("This is an offline class. Please attend at the class location.");
    return;
  }

  if (!selectedClass.meetingUrl) {
    showMessage("Your instructor's meeting link has not been added yet.");
    return;
  }

  window.open(
    selectedClass.meetingUrl,
    "_blank",
    "noopener,noreferrer"
  );
});

getElement("cameraButton").addEventListener("click", async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    showMessage(
      "Camera preview requires localhost or a secure HTTPS connection."
    );
    return;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;

    cameraPreview.srcObject = null;
    cameraPreview.hidden = true;
    videoPlaceholder.hidden = false;

    getElement("cameraButton").textContent = "📷 Camera Preview";
    showMessage("Camera preview stopped.");
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    cameraPreview.srcObject = cameraStream;
    cameraPreview.hidden = false;
    videoPlaceholder.hidden = true;

    getElement("cameraButton").textContent = "📷 Stop Camera";
    showMessage("Your local camera preview is on.");
  } catch (error) {
    showMessage(
      "Camera access failed. Check browser permissions and try again."
    );
  }
});

getElement("micButton").addEventListener("click", () => {
  showMessage(
    "Your microphone is not connected to a live call on this demo page. " +
    "Use the microphone controls inside your actual meeting."
  );
});

getElement("leaveButton").addEventListener("click", () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  window.location.href = "classes.html";
});

window.addEventListener("pagehide", () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
  }
});