import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { connect, disconnect, isConnected, getLocalStorage, openContractCall } from "@stacks/connect"
import { STACKS_MAINNET, STACKS_TESTNET } from '@stacks/network';
import {
    fetchCallReadOnlyFunction,
    cvToJSON,
    cvToValue,
    uintCV,
    principalCV,
    stringUtf8CV,
    PostConditionMode,
    Pc
} from '@stacks/transactions'
import { Commitment, UserStats, CommitmentStatus, ContractError } from '@/types';

const USE_TESTNET = import.meta.env.VITE_USE_TESTNET === 'true';
const MIN_DEADLINE_BLOCKS = 144; // ~1 day
const MAX_DEADLINE_BLOCKS = 52560; // ~365 days
const PLATFORM_FEE = 50; // 0.5% (50/10000)
const FEE_DENOMINATOR = 10000;


const NETWORK = USE_TESTNET ? STACKS_TESTNET : STACKS_MAINNET;
const NETWORK_NAME = USE_TESTNET ? 'testnet' : 'mainnet';
const API_BASE_URL = USE_TESTNET
    ? 'https://api.testnet.hiro.so'
    : 'https://api.mainnet.hiro.so';

const CONTRACT_ADDRESS = 'ST91HVF7FDNQ4J4KGGC0DXDM4EV2DY9Y8513EP1H'
const CONTRACT_NAME = 'DoOrPay'



interface DoOrPayContextType {
    connected: boolean;
    address: string | null;
    balance: number | null;
    isLoading: boolean;
    error: string | null;
    commitments: Commitment[];
    userCommitments: Commitment[];
    userStats: UserStats | null;
    network: typeof NETWORK;
    networkName: typeof NETWORK_NAME;
    connectWallet: () => Promise<void>;
    disconnectWallet: () => void;
    fetchBalance: () => Promise<void>;
    formatAddress: (address: string | null) => string;
    // Read functions
    getCommitment: (commitmentId: number) => Promise<Commitment | null>;
    getCommitmentCount: () => Promise<number>;
    getUserStats: (user?: string) => Promise<UserStats>;
    getCommitmentStatus: (commitmentId: number) => Promise<CommitmentStatus | null>;
    getTotalForfeited: () => Promise<number>;
    calculateFee: (amount: number) => number;
    fetchAllCommitments: () => Promise<void>;
    fetchUserCommitments: () => Promise<void>;
    fetchUserStats: () => Promise<void>;
    // Write functions
    createCommitment: (goal: string, stakeAmount: number, deadlineBlocks: number) => Promise<void>;
    completeCommitment: (commitmentId: number) => Promise<void>;
    forfeitCommitment: (commitmentId: number) => Promise<void>;
    extendDeadline: (commitmentId: number, additionalBlocks: number) => Promise<void>;
    increaseStake: (commitmentId: number, additionalAmount: number) => Promise<void>;
    // Constants
    MIN_DEADLINE_BLOCKS: number;
    MAX_DEADLINE_BLOCKS: number;
    PLATFORM_FEE: number;
    FEE_DENOMINATOR: number;
}

const DoOrPayContext = createContext<DoOrPayContextType | undefined>(undefined);

export const useDoOrPay = (): DoOrPayContextType => {
    const context = useContext(DoOrPayContext);
    if (!context) {
        throw new Error('useDoOrPay must be used within a DoOrPayProvider');
    }
    return context;
};

interface DoOrPayProviderProps {
    children: ReactNode;
}

export const DoOrPayProvider: React.FC<DoOrPayProviderProps> = ({ children }) => {
    const [connected, setConnected] = useState(false);
    const [address, setAddress] = useState<string | null>(null);
    const [balance, setBalance] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [commitments, setCommitments] = useState<Commitment[]>([]);
    const [userCommitments, setUserCommitments] = useState<Commitment[]>([]);
    const [userStats, setUserStats] = useState<UserStats | null>(null);

    // Check if wallet is already connected on mount
    useEffect(() => {
        checkConnection();
    }, []);

    // Fetch balance when address changes
    useEffect(() => {
        if (address) {
            fetchBalance();
        }
    }, [address]);

    // Fetch commitments on mount
    useEffect(() => {
        fetchAllCommitments();
    }, []);

    // Fetch user commitments and stats when address changes
    useEffect(() => {
        if (address) {
            fetchUserCommitments();
            fetchUserStats();
        }
    }, [address]);

    const checkConnection = () => {
        if (isConnected()) {
            setConnected(true);
            const data = getLocalStorage();
            if (data?.addresses?.stx?.[0]?.address) {
                setAddress(data.addresses.stx[0].address);
            }
        }
    };

    const connectWallet = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await connect();
            if (response) {
                setConnected(true);
                const data = getLocalStorage();
                if (data?.addresses?.stx?.[0]?.address) {
                    setAddress(data.addresses.stx[0].address);
                }
            }
        } catch (err) {
            console.error('Error connecting wallet:', err);
            setError('Failed to connect wallet');
        } finally {
            setIsLoading(false);
        }
    };

    const disconnectWallet = useCallback(() => {
        disconnect();
        try {
            localStorage.removeItem('stacks-session');
            localStorage.removeItem('blockstack-session');
        } catch (e) {
            console.error('Error clearing localStorage:', e);
        }
        setConnected(false);
        setAddress(null);
        setBalance(null);
        setError(null);
        setUserCommitments([]);
        setUserStats(null);
    }, []);

    const fetchBalance = useCallback(async () => {
        if (!address) return;

        try {
            setIsLoading(true);
            const response = await fetch(`${API_BASE_URL}/extended/v1/address/${address}/stx`);
            const data = await response.json();
            const balanceInSTX = parseInt(data.balance || '0') / 1_000_000;
            setBalance(balanceInSTX);
            setError(null);
        } catch (err) {
            console.error('Error fetching balance:', err);
            setError('Failed to fetch balance');
        } finally {
            setIsLoading(false);
        }
    }, [address]);

    const formatAddress = (addr: string | null): string => {
        if (!addr) return '';
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
    };

    const calculateFee = (amount: number): number => {
        return (amount * PLATFORM_FEE) / FEE_DENOMINATOR;
    };

    // ============ READ-ONLY CONTRACT FUNCTIONS ============

    const getCommitment = useCallback(async (commitmentId: number): Promise<Commitment | null> => {
        try {
            const result = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-commitment',
                functionArgs: [uintCV(commitmentId)],
                network: NETWORK,
                senderAddress: CONTRACT_ADDRESS,
            });

            const json = cvToJSON(result);

            if (!json || !json.value || !json.value.value) return null;

            const commitmentData = json.value.value;
            const parsed: Commitment = {
                'commitment-id': commitmentId,
                user: commitmentData.user?.value || '',
                goal: commitmentData.goal?.value || '',
                'stake-amount': parseInt(commitmentData['stake-amount']?.value || '0') / 1_000_000,
                deadline: parseInt(commitmentData.deadline?.value || '0'),
                created: parseInt(commitmentData.created?.value || '0'),
                'completed-at': commitmentData['completed-at']?.value
                    ? parseInt(commitmentData['completed-at'].value.value || '0')
                    : null,
                'forfeited-at': commitmentData['forfeited-at']?.value
                    ? parseInt(commitmentData['forfeited-at'].value.value || '0')
                    : null,
                status: commitmentData.status?.value as 'active' | 'completed' | 'forfeited',
            };

            return parsed;
        } catch (err) {
            console.error('Error getting commitment:', err);
            return null;
        }
    }, []);

    const getCommitmentCount = useCallback(async (): Promise<number> => {
        try {
            const result = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-commitment-count',
                functionArgs: [],
                network: NETWORK,
                senderAddress: CONTRACT_ADDRESS,
            });
            const json = cvToJSON(result);
            return parseInt(json.value) || 0;
        } catch (err) {
            console.error('Error getting commitment count:', err);
            return 0;
        }
    }, []);

    const getUserStats = useCallback(async (user?: string): Promise<UserStats> => {
        const userAddress = user || address || CONTRACT_ADDRESS;

        try {
            const result = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-user-stats',
                functionArgs: [principalCV(userAddress)],
                network: NETWORK,
                senderAddress: CONTRACT_ADDRESS,
            });

            const json = cvToJSON(result);

            if (!json || !json.value) {
                return {
                    'active-count': 0,
                    'completed-count': 0,
                    'forfeited-count': 0,
                    'total-staked': 0,
                    'total-lost': 0,
                };
            }

            const statsData = json.value;
            const parsed: UserStats = {
                'active-count': parseInt(statsData['active-count']?.value || '0'),
                'completed-count': parseInt(statsData['completed-count']?.value || '0'),
                'forfeited-count': parseInt(statsData['forfeited-count']?.value || '0'),
                'total-staked': parseInt(statsData['total-staked']?.value || '0') / 1_000_000,
                'total-lost': parseInt(statsData['total-lost']?.value || '0') / 1_000_000,
            };

            return parsed;
        } catch (err) {
            console.error('Error getting user stats:', err);
            return {
                'active-count': 0,
                'completed-count': 0,
                'forfeited-count': 0,
                'total-staked': 0,
                'total-lost': 0,
            };
        }
    }, [address]);

    const getCommitmentStatus = useCallback(async (commitmentId: number): Promise<CommitmentStatus | null> => {
        try {
            const result = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-commitment-status',
                functionArgs: [uintCV(commitmentId)],
                network: NETWORK,
                senderAddress: CONTRACT_ADDRESS,
            });

            const json = cvToJSON(result);

            if (!json || !json.value || !json.value.value) return null;

            const statusData = json.value.value;
            const parsed: CommitmentStatus = {
                'commitment-id': parseInt(statusData['commitment-id']?.value || '0'),
                user: statusData.user?.value || '',
                goal: statusData.goal?.value || '',
                'stake-amount': parseInt(statusData['stake-amount']?.value || '0') / 1_000_000,
                deadline: parseInt(statusData.deadline?.value || '0'),
                'blocks-remaining': parseInt(statusData['blocks-remaining']?.value || '0'),
                'is-overdue': statusData['is-overdue']?.value === true,
                status: statusData.status?.value || '',
                'can-complete': statusData['can-complete']?.value === true,
                'can-forfeit': statusData['can-forfeit']?.value === true,
            };

            return parsed;
        } catch (err) {
            console.error('Error getting commitment status:', err);
            return null;
        }
    }, []);

    const getTotalForfeited = useCallback(async (): Promise<number> => {
        try {
            const result = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-total-forfeited',
                functionArgs: [],
                network: NETWORK,
                senderAddress: CONTRACT_ADDRESS,
            });
            const json = cvToJSON(result);
            return parseInt(json.value) / 1_000_000 || 0;
        } catch (err) {
            console.error('Error getting total forfeited:', err);
            return 0;
        }
    }, []);

    const fetchAllCommitments = useCallback(async () => {
        try {
            setIsLoading(true);
            const count = await getCommitmentCount();
            const fetchedCommitments: Commitment[] = [];

            for (let i = 1; i <= count; i++) {
                const commitment = await getCommitment(i);
                if (commitment) {
                    fetchedCommitments.push(commitment);
                }
            }

            setCommitments(fetchedCommitments);
        } catch (err) {
            console.error('Error fetching commitments:', err);
            setError('Failed to fetch commitments');
        } finally {
            setIsLoading(false);
        }
    }, [getCommitmentCount, getCommitment]);

    const fetchUserCommitments = useCallback(async () => {
        if (!address) return;

        try {
            const count = await getCommitmentCount();
            const fetchedCommitments: Commitment[] = [];

            console.log('Fetching user commitments for address:', address);

            for (let i = 1; i <= count; i++) {
                const commitment = await getCommitment(i);
                if (commitment && commitment.user === address) {
                    fetchedCommitments.push(commitment);
                }
            }

            console.log('User commitments found:', fetchedCommitments.length);
            setUserCommitments(fetchedCommitments);
        } catch (err) {
            console.error('Error fetching user commitments:', err);
        }
    }, [getCommitmentCount, getCommitment, address]);

    const fetchUserStats = useCallback(async () => {
        if (!address) return;

        try {
            const stats = await getUserStats();
            setUserStats(stats);
        } catch (err) {
            console.error('Error fetching user stats:', err);
        }
    }, [getUserStats, address]);

    // ============ WRITE CONTRACT FUNCTIONS ============

    const createCommitment = useCallback(async (
        goal: string,
        stakeAmount: number,
        deadlineBlocks: number
    ): Promise<void> => {
        if (!address) {
            throw new Error('Wallet not connected');
        }

        const amountInMicroSTX = Math.floor(stakeAmount * 1_000_000);
        const safeGoal = goal.slice(0, 500);

        const postConditions = [
            Pc.principal(address).willSendEq(amountInMicroSTX).ustx()
        ];

        console.log('Creating commitment with:', {
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            goal: safeGoal,
            stakeAmount: amountInMicroSTX,
            deadlineBlocks,
            network: NETWORK_NAME
        });

        return new Promise((resolve, reject) => {
            openContractCall({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'create-commitment',
                functionArgs: [
                    stringUtf8CV(safeGoal),
                    uintCV(amountInMicroSTX),
                    uintCV(deadlineBlocks)
                ],
                network: NETWORK,
                postConditionMode: PostConditionMode.Deny,
                postConditions,
                onFinish: async (data) => {
                    console.log('Commitment creation finished:', data);
                    setTimeout(() => {
                        fetchAllCommitments();
                        fetchUserCommitments();
                        fetchUserStats();
                        fetchBalance();
                    }, 5000);
                    resolve();
                },
                onCancel: () => {
                    console.log('Commitment creation cancelled');
                    reject(new Error('Transaction cancelled by user'));
                },
            });
        });
    }, [address, fetchAllCommitments, fetchUserCommitments, fetchUserStats, fetchBalance]);

    const completeCommitment = useCallback(async (commitmentId: number): Promise<void> => {
        if (!address) {
            throw new Error('Wallet not connected');
        }

        console.log('Completing commitment:', commitmentId);

        return new Promise((resolve, reject) => {
            openContractCall({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'complete-commitment',
                functionArgs: [uintCV(commitmentId)],
                network: NETWORK,
                postConditionMode: PostConditionMode.Allow,
                postConditions: [],
                onFinish: async (data) => {
                    console.log('Completion finished:', data);
                    setTimeout(() => {
                        fetchAllCommitments();
                        fetchUserCommitments();
                        fetchUserStats();
                        fetchBalance();
                    }, 5000);
                    resolve();
                },
                onCancel: () => {
                    console.log('Completion cancelled');
                    reject(new Error('Transaction cancelled by user'));
                },
            });
        });
    }, [address, fetchAllCommitments, fetchUserCommitments, fetchUserStats, fetchBalance]);

    const forfeitCommitment = useCallback(async (commitmentId: number): Promise<void> => {
        if (!address) {
            throw new Error('Wallet not connected');
        }

        console.log('Forfeiting commitment:', commitmentId);

        return new Promise((resolve, reject) => {
            openContractCall({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'forfeit-commitment',
                functionArgs: [uintCV(commitmentId)],
                network: NETWORK,
                postConditionMode: PostConditionMode.Allow,
                postConditions: [],
                onFinish: async (data) => {
                    console.log('Forfeit finished:', data);
                    setTimeout(() => {
                        fetchAllCommitments();
                        fetchUserCommitments();
                        fetchUserStats();
                    }, 5000);
                    resolve();
                },
                onCancel: () => {
                    console.log('Forfeit cancelled');
                    reject(new Error('Transaction cancelled by user'));
                },
            });
        });
    }, [address, fetchAllCommitments, fetchUserCommitments, fetchUserStats]);

    const extendDeadline = useCallback(async (
        commitmentId: number,
        additionalBlocks: number
    ): Promise<void> => {
        if (!address) {
            throw new Error('Wallet not connected');
        }

        console.log('Extending deadline:', {
            commitmentId,
            additionalBlocks
        });

        return new Promise((resolve, reject) => {
            openContractCall({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'extend-deadline',
                functionArgs: [
                    uintCV(commitmentId),
                    uintCV(additionalBlocks)
                ],
                network: NETWORK,
                postConditionMode: PostConditionMode.Allow,
                postConditions: [],
                onFinish: async (data) => {
                    console.log('Deadline extension finished:', data);
                    setTimeout(() => {
                        fetchAllCommitments();
                        fetchUserCommitments();
                    }, 5000);
                    resolve();
                },
                onCancel: () => {
                    console.log('Deadline extension cancelled');
                    reject(new Error('Transaction cancelled by user'));
                },
            });
        });
    }, [address, fetchAllCommitments, fetchUserCommitments]);

    const increaseStake = useCallback(async (
        commitmentId: number,
        additionalAmount: number
    ): Promise<void> => {
        if (!address) {
            throw new Error('Wallet not connected');
        }

        const amountInMicroSTX = Math.floor(additionalAmount * 1_000_000);

        const postConditions = [
            Pc.principal(address).willSendEq(amountInMicroSTX).ustx()
        ];

        console.log('Increasing stake:', {
            commitmentId,
            additionalAmount: amountInMicroSTX
        });

        return new Promise((resolve, reject) => {
            openContractCall({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'increase-stake',
                functionArgs: [
                    uintCV(commitmentId),
                    uintCV(amountInMicroSTX)
                ],
                network: NETWORK,
                postConditionMode: PostConditionMode.Deny,
                postConditions,
                onFinish: async (data) => {
                    console.log('Stake increase finished:', data);
                    setTimeout(() => {
                        fetchAllCommitments();
                        fetchUserCommitments();
                        fetchUserStats();
                        fetchBalance();
                    }, 5000);
                    resolve();
                },
                onCancel: () => {
                    console.log('Stake increase cancelled');
                    reject(new Error('Transaction cancelled by user'));
                },
            });
        });
    }, [address, fetchAllCommitments, fetchUserCommitments, fetchUserStats, fetchBalance]);

    const value: DoOrPayContextType = {
        connected,
        address,
        balance,
        isLoading,
        error,
        commitments,
        userCommitments,
        userStats,
        network: NETWORK,
        networkName: NETWORK_NAME,
        connectWallet,
        disconnectWallet,
        fetchBalance,
        formatAddress,
        getCommitment,
        getCommitmentCount,
        getUserStats,
        getCommitmentStatus,
        getTotalForfeited,
        calculateFee,
        fetchAllCommitments,
        fetchUserCommitments,
        fetchUserStats,
        createCommitment,
        completeCommitment,
        forfeitCommitment,
        extendDeadline,
        increaseStake,
        MIN_DEADLINE_BLOCKS,
        MAX_DEADLINE_BLOCKS,
        PLATFORM_FEE,
        FEE_DENOMINATOR,
    };

    return (
        <DoOrPayContext.Provider value={value}>
            {children}
        </DoOrPayContext.Provider>
    );
};

export default DoOrPayContext;