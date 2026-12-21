import React, { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { cardService } from "../../services/cardService";
import { getApiErrorMessage } from "../../api/api";
import type { CardData, EditCardPayload } from "../../types/card";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import QuestCardModalDelete from "../QuestCardModalDelete/QuestCardModalDelete";
import QuestCardEdit from "../QuestCardEdit/QuestCardEdit";
import css from "./QuestCard.module.css";
import { MdOutlineStar } from "react-icons/md";
import { formatDisplayDate, isQuestDueSoon } from "../../utils/dateUtils";
import { BsFire } from "react-icons/bs";

interface QuestCardProps {
    card: CardData;
    readOnly?: boolean;
}

const toEditPayload = (card: CardData): EditCardPayload => ({
    title: card.title,
    difficulty: card.difficulty,
    category: card.category,
    date: card.date.split("T")[0],
    time: card.time,
});

export default function QuestCard({ card, readOnly = false }: QuestCardProps) {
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
            toast.success("Quest updated!");
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const deleteMutation = useMutation({
        mutationFn: (cardId: string) => cardService.deleteCard(cardId),
        onSuccess: () => {
            toast.success("Quest deleted!");
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const completeMutation = useMutation({
        mutationFn: (cardId: string) => cardService.completeCard(cardId),
        onSuccess: () => {
            toast.success("Quest completed! Great job!");
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
        onError: handleMutationError,
    });

    const handleOpenEdit = () => {
        if (readOnly || isEditing) {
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

    const difficultyClass = css[`difficulty${card.difficulty}`];
    const categoryClass = css[`category${card.category}`];

    return (
        <div
            ref={cardRef}
            className={`${css.cardContainer} ${readOnly ? css.readOnly : ""}`}
            onClick={handleOpenEdit}
        >
            {isConfirmingDelete && (
                <QuestCardModalDelete
                    onConfirm={handleDeleteConfirm}
                    onCancel={() => setIsConfirmingDelete(false)}
                />
            )}

            {isEditing ? (
                <QuestCardEdit
                    editedCard={editedCard}
                    onSave={handleSave}
                    onDelete={(e) => {
                        e.stopPropagation();
                        setIsConfirmingDelete(true);
                    }}
                    onComplete={handleComplete}
                    onChange={handleChange}
                    isSaving={editMutation.isPending}
                    isDeleting={deleteMutation.isPending}
                    isCompleting={completeMutation.isPending}
                />
            ) : (
                <>
                    <div className={css.cardHeader}>
                        <div className={css.cardHeaderSelector}>
                            <div
                                className={`${css.roundLevelSelector} ${difficultyClass}`}
                            ></div>
                            <div className={css.levelTitle}>
                                {card.difficulty}
                            </div>
                        </div>
                        {readOnly ? (
                            <MdOutlineStar
                                color="#00d7ff"
                                className={css.starIcon}
                                aria-hidden="true"
                            />
                        ) : (
                            <button
                                type="button"
                                className={css.iconButton}
                                onClick={handleComplete}
                                disabled={completeMutation.isPending}
                                aria-label="Complete quest"
                            >
                                <MdOutlineStar
                                    color="#00d7ff"
                                    className={css.starIcon}
                                />
                            </button>
                        )}
                    </div>
                    <div className={css.cardTitle}>{card.title}</div>
                    <div className={css.dateContainer}>
                        <div className={css.dayTitle}>
                            {formatDisplayDate(card.date)}, {card.time}
                        </div>
                        {isQuestDueSoon(card.date, card.time) && (
                            <BsFire
                                color="#ff851c"
                                className={css.fireIcon}
                                size={18}
                            />
                        )}
                    </div>
                    <div className={css.cardBottomContainer}>
                        <div
                            className={`${css.categorySelector} ${categoryClass}`}
                        >
                            <div className={css.categoryTitle}>
                                {card.category}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
