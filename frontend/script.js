
const USERS_KEY = "kalaConnectUsers";
const SESSION_KEY = "kalaConnectLoggedIn";
const TOKEN_KEY = "kalaConnectToken";
const DEFAULT_PHOTO = "https://placehold.co/150x150?text=Profile";

const API_URL = "https://kalaconnect-2026-2.onrender.com/api";
// ========================================
// GET AND SAVE USERS
// ========================================

function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ========================================
// GET CURRENT USER
// ========================================

function getCurrentUser() {

    const email = localStorage.getItem(SESSION_KEY);

    if (!email) return null;

    return getUsers().find(user => user.email === email) || null;
}

// ========================================
// DISPLAY MESSAGES
// ========================================

function setMessage(id, text) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = text;
    }
}

// ========================================
// READ PROFILE PHOTO
// ========================================

function readPhoto(file) {

    return new Promise((resolve, reject) => {

        if (!file) {
            resolve("");
            return;
        }

        if (!file.type.startsWith("image/")) {
            reject(new Error("Please select an image file."));
            return;
        }

        if (file.size > 500 * 1024) {
            reject(new Error("Please choose an image smaller than 500 KB."));
            return;
        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);

        reader.onerror = () => {
            reject(new Error("Unable to read the photo."));
        };

        reader.readAsDataURL(file);
    });
}

// ========================================
// REGISTER
// ========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();

        const email = document.getElementById("regEmail").value.trim().toLowerCase();

        const password = document.getElementById("regPassword").value;

        const phone = document.getElementById("phone").value.trim();

        const city = document.getElementById("city").value.trim();

        const role = document.getElementById("role").value;

        // GET SELECTED CLASS
        const selectedClassElement =
            document.getElementById("selectedClass");

        const selectedClass =
            role === "student" && selectedClassElement
                ? selectedClassElement.value
                : "";

        // GET OPTIONAL PARENT EMAIL
        const parentEmailElement =
            document.getElementById("parentEmail");

        const parentEmail =
            role === "student" && parentEmailElement
                ? parentEmailElement.value.trim().toLowerCase()
                : "";

        // VALIDATE STUDENT CLASS SELECTION
        if (role === "student" && !selectedClass) {

            setMessage(
                "registerMessage",
                "Please select the class you want to join."
            );

            return;
        }

        try {

            const response = await fetch(`${API_URL}/auth/register`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    name,
                    email,
                    password,
                    phone,
                    city,
                    role,
                    selectedClass,
                    parentEmail

                })

            });

            const data = await response.json();

            if (!response.ok) {

                setMessage(
                    "registerMessage",
                    data.message || "Registration failed."
                );

                return;
            }

            setMessage(
                "registerMessage",
                (data.message || "Registration successful!") +
                " Redirecting to login..."
            );

            registerForm.reset();

            // HIDE CLASS SELECTION AFTER RESET
            const classSelection =
                document.getElementById("classSelection");

            if (classSelection) {
                classSelection.hidden = true;
            }

            if (selectedClassElement) {
                selectedClassElement.required = false;
            }

            // HIDE PARENT EMAIL AFTER RESET
            const parentEmailSection =
                document.getElementById("parentEmailSection");

            if (parentEmailSection) {
                parentEmailSection.hidden = true;
            }

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1000);

        } catch (error) {

            console.error("Registration error:", error);

            setMessage(
                "registerMessage",
                "Cannot connect to server. Please try again."
            );
        }

    });

}

// ========================================
// LOGIN
// ========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        const email = document.getElementById("email").value.trim().toLowerCase();

        const password = document.getElementById("password").value;

        try {

            const response = await fetch(`${API_URL}/auth/login`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });

            const data = await response.json();

            if (!response.ok) {

                setMessage(
                    "loginMessage",
                    data.message || "Login failed."
                );

                return;
            }

            // SAVE JWT TOKEN
            localStorage.setItem(TOKEN_KEY, data.token);

            // SAVE LOGGED-IN USER EMAIL
            localStorage.setItem(SESSION_KEY, data.user.email);

            // KEEP EXISTING PROFILE AND JOINED CLASS DATA
            const users = getUsers();

            const existingIndex = users.findIndex(
                user => user.email === data.user.email
            );

            const userDetails = {

                ...data.user,

                phone: data.user.phone || "",

                city: data.user.city || "",

                photo: existingIndex >= 0
                    ? users[existingIndex].photo || ""
                    : "",

                joinedClasses: existingIndex >= 0
                    ? users[existingIndex].joinedClasses || []
                    : []

            };

            if (existingIndex >= 0) {

                users[existingIndex] = userDetails;

            } else {

                users.push(userDetails);

            }

            saveUsers(users);

            setMessage(
                "loginMessage",
                "Login successful!"
            );

            setTimeout(() => {

                if (data.user.role === "admin") {

                    window.location.href = "admin.html";

                } else if (data.user.role === "instructor") {

                    window.location.href = "instructor.html";

                } else {

                    // OPEN THE STUDENT'S SELECTED CLASS
                    const selectedClass = data.user.selectedClass;

                    if (selectedClass) {

                        window.location.href =
                            "classes.html?class=" +
                            encodeURIComponent(selectedClass);

                    } else {

                        window.location.href = "classes.html";

                    }

                }

            }, 500);

        } catch (error) {

            console.error("Login error:", error);

            setMessage(
                "loginMessage",
                "Cannot connect to server. Please try again."
            );
        }

    });

}

// ========================================
// PROFILE
// ========================================

const profileContent = document.getElementById("profileContent");

const editProfileForm = document.getElementById("editProfileForm");

function showProfile() {

    const user = getCurrentUser();

    if (!user) {

        window.location.href = "login.html";

        return;
    }

    document.getElementById("profileName").textContent = user.name;

    document.getElementById("profileEmail").textContent = user.email;

    document.getElementById("profilePhone").textContent =
        user.phone || "Not provided";

    document.getElementById("profileCity").textContent =
        user.city || "Not provided";

    document.getElementById("profileImage").src =
        user.photo || DEFAULT_PHOTO;
}

if (profileContent) {

    showProfile();

    // EDIT PROFILE BUTTON
    document.getElementById("editProfileButton").addEventListener("click", () => {

        const user = getCurrentUser();

        if (!user) return;

        document.getElementById("editName").value = user.name;

        document.getElementById("editEmail").value = user.email;

        document.getElementById("editPhone").value = user.phone || "";

        document.getElementById("editCity").value = user.city || "";

        document.getElementById("editPhoto").value = "";

        document.getElementById("editPassword").value = "";

        profileContent.hidden = true;

        editProfileForm.hidden = false;

    });

    // CANCEL PROFILE EDITING
    document.getElementById("cancelEditButton").addEventListener("click", () => {

        editProfileForm.hidden = true;

        profileContent.hidden = false;

        setMessage("editMessage", "");

    });

    // UPDATE PROFILE
    editProfileForm.addEventListener("submit", async event => {

        event.preventDefault();

        const currentUser = getCurrentUser();

        if (!currentUser) return;

        const newEmail =
            document.getElementById("editEmail").value.trim().toLowerCase();

        const newPassword =
            document.getElementById("editPassword").value;

        const photoFile =
            document.getElementById("editPhoto").files[0];

        try {

            const users = getUsers();

            // CHECK DUPLICATE EMAIL
            if (users.some(user =>
                user.email === newEmail &&
                user.email !== currentUser.email
            )) {

                setMessage(
                    "editMessage",
                    "That email is already used by another account."
                );

                return;
            }

            const photo = await readPhoto(photoFile);

            const index = users.findIndex(
                user => user.email === currentUser.email
            );

            if (index === -1) return;

            users[index] = {

                ...users[index],

                name: document.getElementById("editName").value.trim(),

                email: newEmail,

                phone: document.getElementById("editPhone").value.trim(),

                city: document.getElementById("editCity").value.trim(),

                password: newPassword || currentUser.password,

                photo: photo || currentUser.photo || ""

            };

            saveUsers(users);

            localStorage.setItem(SESSION_KEY, newEmail);

            editProfileForm.hidden = true;

            profileContent.hidden = false;

            showProfile();

            setMessage(
                "profileMessage",
                "Profile updated successfully!"
            );

        } catch (error) {

            setMessage("editMessage", error.message);

        }

    });

}

// ========================================
// LOGOUT
// ========================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", () => {

        const confirmLogout = confirm("Are you sure you want to logout?");

        if (!confirmLogout) return;

        localStorage.removeItem(SESSION_KEY);

        localStorage.removeItem(TOKEN_KEY);

        window.location.href = "login.html";

    });

}

// ========================================
// CLASSES AND JOINED CLASSES
// ========================================

const joinedClassesElement = document.getElementById("joinedClasses");

function getKalaUsers() {

    return JSON.parse(
        localStorage.getItem("kalaConnectUsers") || "[]"
    );

}

function getKalaUser() {

    const email = localStorage.getItem("kalaConnectLoggedIn");

    if (!email) return null;

    return getKalaUsers().find(
        user => user.email === email
    ) || null;

}

// DISPLAY JOINED CLASSES
function showJoinedClasses() {

    if (!joinedClassesElement) return;

    const user = getKalaUser();

    if (!user) {

        joinedClassesElement.textContent =
            "Please log in to join and view your classes.";

        return;
    }

    const classes = user.joinedClasses || [];

    joinedClassesElement.textContent = classes.length
        ? classes.join(", ")
        : "You have not joined any classes yet.";

}

if (joinedClassesElement) {

    showJoinedClasses();

}

// ========================================
// JOIN CLASS BUTTON
// ========================================

document.querySelectorAll(".join-class").forEach(button => {

    button.addEventListener("click", () => {

        const user = getKalaUser();

        if (!user) {

            alert("Please log in before joining a class.");

            window.location.href = "login.html";

            return;
        }

        const className = button.dataset.class;

        const users = getKalaUsers();

        const index = users.findIndex(
            item => item.email === user.email
        );

        if (index === -1) return;

        users[index].joinedClasses =
            users[index].joinedClasses || [];

        if (!users[index].joinedClasses.includes(className)) {

            users[index].joinedClasses.push(className);

            localStorage.setItem(
                USERS_KEY,
                JSON.stringify(users)
            );

        }

        window.location.href =
            "video-class.html?class=" +
            encodeURIComponent(className);

    });

});
