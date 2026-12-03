const classId = "6aff0693c0efa9f4ca8270f9";

async function testMeetingLink() {
    try {
        const response = await fetch(
            `http://localhost:5000/api/classes/meeting-link/${classId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    meetingLink: "https://example.com/test-meeting"
                })
            }
        );

       const data = await response.text();
console.log("Status:", response.status);
console.log("Response:", data);
        console.log(data);

    } catch (error) {
        console.log("Error:", error.message);
    }
}

testMeetingLink();