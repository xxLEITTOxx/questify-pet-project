export const getTodayDateString = (): string => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

export const formatDisplayDate = (dateString: string): string => {
    // Normalize date without time to avoid timezone shifts.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Backend may return ISO timestamps (YYYY-MM-DDTHH:mm:ss.sssZ).
    // Replacing dashes with slashes parses the date in the local timezone.
    const cardDateLocal = new Date(dateString.split("T")[0].replace(/-/g, "/"));

    if (cardDateLocal.getTime() === today.getTime()) {
        return "TODAY";
    }

    if (cardDateLocal.getTime() === tomorrow.getTime()) {
        return "TOMORROW";
    }

    return cardDateLocal.toLocaleDateString("en-US", { weekday: "long" });
};

export const isQuestDueSoon = (date: string, time: string): boolean => {
    const deadlineString = `${date.split("T")[0]}T${time}:00`;
    const deadline = new Date(deadlineString).getTime();
    const now = Date.now();
    const difference = deadline - now;
    const oneHour = 60 * 60 * 1000;

    return difference > 0 && difference <= oneHour;
};
