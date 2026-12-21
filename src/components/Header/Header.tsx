import { useState } from "react";
import axios from "axios";
import { GoTrophy } from "react-icons/go";
import { RiLogoutCircleRLine } from "react-icons/ri";
import css from "./Header.module.css";
import toast from "react-hot-toast";
import { authService } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage, isTokenExpired } from "../../api/api";

interface HeaderProps {
    onCreateChallenge: () => void;
}

export default function Header({ onCreateChallenge }: HeaderProps) {
    const { logout, user, token } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const userInitial = user?.email?.[0]?.toUpperCase() || "";
    const userName = (user?.email?.split("@")[0] || userInitial).trim();

    const handleLogout = async () => {
        if (isLoggingOut) {
            return;
        }

        setIsLoggingOut(true);

        try {
            if (token && !isTokenExpired(token)) {
                await authService.logout();
            }
            toast.success("Вы успешно вышли!");
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                toast.success("Вы успешно вышли!");
            } else {
                toast.error(
                    getApiErrorMessage(error, "Не удалось выйти из системы.")
                );
            }
        } finally {
            logout();
            setIsLoggingOut(false);
        }
    };

    return (
        <header className={css.siteHeader}>
            <div className="container">
                <div className={css.headerContainer}>
                    <div className={css.logo}>Questify</div>
                    <div className={css.userInfo}>
                        <div className={css.userAvatar}>{userInitial}</div>
                        <div className={css.userName}>
                            {userName}&apos;s Quest Log
                        </div>
                    </div>
                    <div className={css.actions}>
                        <button
                            type="button"
                            className={css.actionButton}
                            onClick={onCreateChallenge}
                            aria-label="Create new challenge"
                        >
                            <div className={css.trophyButtonWrapper}>
                                <GoTrophy className={css.trophyIcon} />
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className={css.actionButton}
                            disabled={isLoggingOut}
                            aria-label="Log out"
                        >
                            <RiLogoutCircleRLine className={css.logoutIcon} />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
