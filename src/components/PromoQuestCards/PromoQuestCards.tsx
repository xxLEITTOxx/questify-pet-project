import QuestCard from "../QuestCard/QuestCard";
import css from "./PromoQuestCards.module.css";
import { promoCardsData } from "./PromoCardsData";
import type { CardData } from "../../types/card";
import { getTodayDateString } from "../../utils/dateUtils";

export default function PromoQuestCards() {
    const today = getTodayDateString();
    const cards: CardData[] = promoCardsData.map((card) => ({
        ...card,
        _id: `promo-${card.id}`,
        date: today,
        time: "12:00",
        status: "Incomplete",
    }));

    return (
        <div className={css.contained} aria-hidden="true">
            <div className={css.diagonalCanvas}>
                <div className={css.marqueeTrack}>
                    {cards.map((card) => (
                        <div key={card._id} className={css.slide}>
                            <div className={`${css.slideInner} ${css.upright}`}>
                                <QuestCard card={card} readOnly />
                            </div>
                        </div>
                    ))}
                    {cards.map((card) => (
                        <div key={`clone-${card._id}`} className={css.slide}>
                            <div className={`${css.slideInner} ${css.upright}`}>
                                <QuestCard card={card} readOnly />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
