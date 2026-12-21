import { useState, useEffect } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { cardService } from "../../services/cardService";
import { getApiErrorMessage } from "../../api/api";
import { getTodayDateString } from "../../utils/dateUtils";
import QuestCard from "../QuestCard/QuestCard";
import QuestCardCreate from "../QuestCardCreate/QuestCardCreate";
import QuestCardCompleted from "../QuestCardCompleted/QuestCardCompleted";
import QuestCardChallenge from "../QuestCardChallenge/QuestCardChallenge";
import QuestGroup from "../QuestGroup/QuestGroup";
import css from "./QuestDashboard.module.css";
import toast from "react-hot-toast";
import type { CardData, CardType } from "../../types/card";

interface DashboardProps {
    creationType: CardType | null;
    onCreationHandled: () => void;
}

type SectionKey = "TODAY" | "TOMORROW" | "DONE";

function QuestDashboard({ creationType, onCreationHandled }: DashboardProps) {
    const [openSections, setOpenSections] = useState<
        Record<SectionKey, boolean>
    >({
        TODAY: true,
        TOMORROW: false,
        DONE: false,
    });

    // Re-render once per minute to keep the "due soon" indicator up to date.
    const [, setCurrentTime] = useState(() => Date.now());

    useEffect(() => {
        const timerId = setInterval(() => {
            setCurrentTime(Date.now());
        }, 60_000);

        return () => clearInterval(timerId);
    }, []);

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ["cards"],
        queryFn: () => cardService.getAllCards().then((res) => res.data),
    });

    useEffect(() => {
        if (!isError) {
            return;
        }

        if (axios.isAxiosError(error) && error.response?.status === 401) {
            return;
        }

        toast.error(
            `Ошибка загрузки карточек: ${getApiErrorMessage(error, "Unknown error")}`,
            { id: "cards-load-error" }
        );
    }, [isError, error]);

    const cards: CardData[] = data?.cards || [];
    const today = getTodayDateString();

    const incompleteCards = cards.filter((c) => c.status === "Incomplete");
    const doneCards = cards.filter((c) => c.status === "Complete");

    const sortCards = (cardArray: CardData[]): CardData[] => {
        return [...cardArray].sort((a, b) => {
            if (a.type === "Task" && b.type === "Challenge") return -1;
            if (a.type === "Challenge" && b.type === "Task") return 1;
            if (a.time < b.time) return -1;
            if (a.time > b.time) return 1;
            return 0;
        });
    };

    const todayCards = sortCards(
        incompleteCards.filter((c) => c.date.split("T")[0] <= today)
    );
    const tomorrowCards = sortCards(
        incompleteCards.filter((c) => c.date.split("T")[0] > today)
    );

    const handleToggleSection = (section: SectionKey) => {
        setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
    };

    const closeForms = () => {
        onCreationHandled();
    };

    const renderCard = (card: CardData) => {
        if (card.type === "Challenge") {
            return <QuestCardChallenge key={card._id} card={card} />;
        }
        return <QuestCard key={card._id} card={card} />;
    };

    const isTodayOpen = Boolean(creationType) || openSections.TODAY;

    return (
        <div className={css.dashboardContainer}>
            <div className="container">
                <QuestGroup
                    title="TODAY"
                    isOpen={isTodayOpen}
                    onToggle={() => handleToggleSection("TODAY")}
                >
                    {creationType && (
                        <QuestCardCreate
                            type={creationType}
                            closeForm={closeForms}
                        />
                    )}
                    {isLoading ? <p>Loading...</p> : todayCards.map(renderCard)}
                </QuestGroup>

                <QuestGroup
                    title="TOMORROW"
                    isOpen={openSections.TOMORROW}
                    onToggle={() => handleToggleSection("TOMORROW")}
                >
                    {tomorrowCards.map(renderCard)}
                </QuestGroup>

                <QuestGroup
                    title="DONE"
                    isOpen={openSections.DONE}
                    onToggle={() => handleToggleSection("DONE")}
                >
                    {doneCards.map((card) => (
                        <QuestCardCompleted key={card._id} cardData={card} />
                    ))}
                </QuestGroup>
            </div>
        </div>
    );
}

export default QuestDashboard;
