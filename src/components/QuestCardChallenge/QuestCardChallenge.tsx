import React, { useState, useRef } from "react";
import css from "./QuestCardChallenge.module.css";
import { MdOutlineClear, MdCheck, MdOutlineSave } from "react-icons/md";
import { GiTrophy } from "react-icons/gi";
import type { CardData, EditCardPayload } from "../../types/card";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cardService } from "../../services/cardService";
import { getApiErrorMessage } from "../../api/api";
import toast from "react-hot-toast";
import { DIFFICULTIES, CATEGORIES } from "../../data/constants";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";
import QuestCardModalDelete from "../QuestCardModalDelete/QuestCardModalDelete";
import { formatDisplayDate, isQuestDueSoon } from "../../utils/dateUtils";
import { BsFire } from "react-icons/bs";

interface Props {
    card: CardData;
}

const toEditPayload = (card: CardData): EditCardPayload => ({
    title: card.title,
    difficulty: card.difficulty,
    category: card.category,
    date: card.date.split("T")[0],
    time: card.time,
});

export default function QuestCardChallenge({ card }: Props) {
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [editedCard, setEditedCard] = useState<EditCardPayload>(() =>
        toEditPayload(card)
    );
    const cardRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();

    useOnClickOutside(cardRef, () => {
        if (!isEditing && !isConfirmingDelete) {
            return;
        }
        setIsEditing(false);
        setIsConfirmingDelete(false);
    });

    useEscapeKey(() => {
        setIsEditing(false);
        setIsConfirmingDelete(false);
    }, isEditing || isConfirmingDelete);

    const handleMutationError = (error: unknown) => {
        toast.error(getApiErrorMessage(error, "An error occurred"));
    };

    const editMutation = useMutation({
        mutationFn: (data: { cardId: string; payload: EditCardPayload }) =>
            cardService.editCard(data.cardId, data.payload),
        onSuccess: () => {
            toast.success("Challenge updated!");
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const deleteMutation = useMutation({
        mutationFn: (cardId: string) => cardService.deleteCard(cardId),
        onSuccess: () => {
            toast.success("Challenge deleted!");
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const completeMutation = useMutation({
        mutationFn: (cardId: string) => cardService.completeCard(cardId),
        onSuccess: () => {
            toast.success("Challenge completed!");
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const handleOpenEdit = () => {
        if (isEditing) {
            return;
        }
        setEditedCard(toEditPayload(card));
        setIsEditing(true);
    };

    const handleSave = (e: React.MouseEvent) => {
        e.stopPropagation();
        editMutation.mutate({ cardId: card._id, payload: editedCard });
    };

    const handleDeleteConfirm = () => {
        deleteMutation.mutate(card._id);
        setIsConfirmingDelete(false);
    };

    const handleComplete = (e: React.MouseEvent) => {
        e.stopPropagation();
        completeMutation.mutate(card._id);
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        e.stopPropagation();
        const { name, value } = e.target;
        setEditedCard((prev) => ({ ...prev, [name]: value }));
    };

    const activeDifficulty = isEditing ? editedCard.difficulty : card.difficulty;
    const difficultyClass = css[`difficulty${activeDifficulty}`];

    return (
        <div
            ref={cardRef}
            className={css.cardContainer}
            onClick={handleOpenEdit}
        >
            {isConfirmingDelete && (
                <QuestCardModalDelete
                    onConfirm={handleDeleteConfirm}
                    onCancel={() => setIsConfirmingDelete(false)}
                />
            )}

            <div className={css.cardHeader}>
                <div className={css.cardHeaderSelector}>
                    <div
                        className={`${css.roundLevelSelector} ${difficultyClass}`}
                    ></div>
                    {isEditing ? (
                        <select
                            name="difficulty"
                            value={editedCard.difficulty}
                            onChange={handleChange}
                            className={css.levelTitle}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {DIFFICULTIES.map((d) => (
                                <option key={d} value={d}>
                                    {d}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className={css.levelTitle}>{card.difficulty}</div>
                    )}
                </div>
                <button
                    type="button"
                    className={css.iconButton}
                    onClick={handleComplete}
                    disabled={completeMutation.isPending}
                    aria-label="Complete challenge"
                >
                    <GiTrophy color="#00d7ff" />
                </button>
            </div>

            <div className={css.challengeHeader}>challenge</div>

            {isEditing ? (
                <input
                    name="title"
                    value={editedCard.title}
                    onChange={handleChange}
                    className={css.cardInput}
                    onClick={(e) => e.stopPropagation()}
                />
            ) : (
                <div className={css.cardTitle}>{card.title}</div>
            )}

            <div
                className={css.dateContainer}
                onClick={(e) => e.stopPropagation()}
            >
                {isEditing ? (
                    <>
                        <input
                            type="date"
                            name="date"
                            value={editedCard.date}
                            onChange={handleChange}
                            className={css.dateInput}
                        />
                        <input
                            type="time"
                            name="time"
                            value={editedCard.time}
                            onChange={handleChange}
                            className={css.dateInput}
                        />
                    </>
                ) : (
                    <div className={css.dayTitleContainer}>
                        <div className={css.dayTitle}>
                            by {formatDisplayDate(card.date)}, {card.time}
                        </div>
                        {isQuestDueSoon(card.date, card.time) && (
                            <BsFire
                                color="#ff851c"
                                className={css.fireIcon}
                                size={18}
                            />
                        )}
                    </div>
                )}
            </div>

            <div className={css.cardBottomContainer}>
                {isEditing ? (
                    <select
                        name="category"
                        value={editedCard.category}
                        onChange={handleChange}
                        className={css.categorySelectorEdit}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                ) : (
                    <div className={css.categorySelector}>
                        <div className={css.categoryTitle}>
                            {card.category}
                        </div>
                    </div>
                )}

                {isEditing && (
                    <div className={css.buttonList}>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={editMutation.isPending}
                            aria-label="Save challenge"
                        >
                            <MdOutlineSave
                                size={20}
                                color="#00d7ff"
                                className={css.iconSave}
                            />
                        </button>
                        <div className={css.separatorContainer}></div>

                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsConfirmingDelete(true);
                            }}
                            disabled={deleteMutation.isPending}
                            aria-label="Delete challenge"
                        >
                            <MdOutlineClear
                                size={20}
                                color="#db0837"
                                className={css.iconSave}
                            />
                        </button>
                        <div className={css.separatorContainer}></div>
                        <button
                            type="button"
                            onClick={handleComplete}
                            disabled={completeMutation.isPending}
                            aria-label="Complete challenge"
                        >
                            <MdCheck
                                size={20}
                                color="#24d40c"
                                className={css.iconSave}
                            />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
