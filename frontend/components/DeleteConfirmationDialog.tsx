"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

type Props = {
    title: string;
    description: string;
    isBusy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function DeleteConfirmationDialog({
    title,
    description,
    isBusy = false,
    onConfirm,
    onCancel,
}: Props) {
    const dialogRef = useRef<HTMLElement>(null);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        cancelButtonRef.current?.focus();
    }, []);

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape" && !isBusy) {
            event.preventDefault();
            onCancel();
            return;
        }

        if (event.key !== "Tab") return;
        const buttons =
            dialogRef.current?.querySelectorAll<HTMLButtonElement>(
                "button:not(:disabled)"
            );
        if (!buttons?.length) return;

        const firstButton = buttons[0];
        const lastButton = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === firstButton) {
            event.preventDefault();
            lastButton.focus();
        } else if (!event.shiftKey && document.activeElement === lastButton) {
            event.preventDefault();
            firstButton.focus();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <section
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-dialog-title"
                aria-describedby="delete-dialog-description"
                onKeyDown={handleKeyDown}
                className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            >
                <h2
                    id="delete-dialog-title"
                    className="text-lg font-extrabold text-[#24272b]"
                >
                    {title}
                </h2>
                <p
                    id="delete-dialog-description"
                    className="mt-2 text-sm leading-6 text-gray-600"
                >
                    {description}
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        onClick={onCancel}
                        disabled={isBusy}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isBusy}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isBusy ? "Deleting…" : "Delete permanently"}
                    </button>
                </div>
            </section>
        </div>
    );
}
