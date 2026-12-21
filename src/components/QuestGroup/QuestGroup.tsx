import React from "react";
import type { ReactNode } from "react";
import css from "./QuestGroup.module.css";
import { IoIosArrowUp, IoIosArrowDown } from "react-icons/io";

interface QuestGroupProps {
    title: string;
    isOpen: boolean;
    onToggle: () => void;
    children: ReactNode;
}

const QuestGroup: React.FC<QuestGroupProps> = ({
    title,
    isOpen,
    onToggle,
    children,
}) => {
    return (
        <div className={css.questGroup}>
            <div className={css.groupHeader} onClick={onToggle}>
                <h2 className={css.groupTitle}>{title}</h2>
                <button
                    type="button"
                    className={css.toggleButton}
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? "Collapse" : "Expand"} ${title}`}
                >
                    {isOpen ? <IoIosArrowUp /> : <IoIosArrowDown />}
                </button>
                <div className={css.dividerLine}></div>
            </div>
            {isOpen && <div className={css.cardGrid}>{children}</div>}
        </div>
    );
};

export default QuestGroup;
