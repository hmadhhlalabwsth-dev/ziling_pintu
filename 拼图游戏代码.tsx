import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { motion, AnimatePresence } from "framer-motion"
import { Clock, X, Image as ImageIcon, Film, Maximize2, Minimize2, Volume2, VolumeX, Maximize, Tag } from "lucide-react"

type PuzzleState = (number | null)[][];
type HistoryEntry = { time: number; moves: number; date: string; code: string };

export default function SlidingPuzzle() {
  const [gridSize, setGridSize] = useState(3);
  const [puzzle, setPuzzle] = useState<PuzzleState>([]);
  const [moves, setMoves] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [backgroundMedia, setBackgroundMedia] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [pageBackground, setPageBackground] = useState<string>('https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Snipaste_2024-09-27_21-06-23-bkX5sJdh3NyU5Y8inJ2BrMrbxIkwYO.png');
  const [time, setTime] = useState(0);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [puzzleSize, setPuzzleSize] = useState({ width: 300, height: 300 });
  const [cellSize, setCellSize] = useState({ width: 100, height: 100 });
  const [history3x3, setHistory3x3] = useState<HistoryEntry[]>([]);
  const [history4x4, setHistory4x4] = useState<HistoryEntry[]>([]);
  const [showSplashScreen, setShowSplashScreen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [completionCode, setCompletionCode] = useState('');
  const [isMusicOn, setIsMusicOn] = useState(true);
  const [isSoundEffectsOn, setIsSoundEffectsOn] = useState(true);
  const [textVisible, setTextVisible] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(1);
  const [imageUploaded, setImageUploaded] = useState(false);
  const [originalMediaSize, setOriginalMediaSize] = useState({ width: 300, height: 300 });
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false); // Added for loading indicator
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const moveSoundRef = useRef<HTMLAudioElement | null>(null);
  const completionSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    initializePuzzle(gridSize);
    loadHistory();
    backgroundMusicRef.current = new Audio('https://hebbkx1anhila5yf.public.blob.vercel-storage.com/background-music.mp3-Wyi3ZyuGDiH5P3Gq3aVaLzE8mIWvuq.mp3');
    backgroundMusicRef.current.loop = true;
    backgroundMusicRef.current.volume = 0.5;
    moveSoundRef.current = new Audio('https://hebbkx1anhila5yf.public.blob.vercel-storage.com/move-sound.mp3-XCO7Cd9YC3eQOi5bdi8XL9wWK0qzXv.mp3');
    completionSoundRef.current = new Audio('https://hebbkx1anhila5yf.public.blob.vercel-storage.com/brass.mp3-DmstsGOHih5AGPCS80OmCaEW5iE1fX.mp3');

    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.play().catch(error => {
        console.error("Error playing background music:", error);
        const startMusic = () => {
          if (backgroundMusicRef.current) {
            backgroundMusicRef.current.play();
            document.removeEventListener('click', startMusic);
          }
        };
        document.addEventListener('click', startMusic);
      });
    }

    setTimeout(() => setTextVisible(true), 500);

    return () => {
      if (backgroundMusicRef.current) {
        backgroundMusicRef.current.pause();
        backgroundMusicRef.current = null;
      }
      if (moveSoundRef.current) {
        moveSoundRef.current = null;
      }
      if (completionSoundRef.current) {
        completionSoundRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (gameStarted && !isComplete) {
      timerRef.current = window.setInterval(() => {
        setTime(prevTime => prevTime + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameStarted, isComplete]);

  useEffect(() => {
    if (backgroundMusicRef.current) {
      if (isMusicOn && !isComplete) {
        backgroundMusicRef.current.play().catch(error => console.error("Error playing background music:", error));
      } else {
        backgroundMusicRef.current.pause();
      }
    }
  }, [isMusicOn, isComplete]);

  const playMoveSound = () => {
    if (isSoundEffectsOn && moveSoundRef.current) {
      moveSoundRef.current.currentTime = 0;
      moveSoundRef.current.play().catch(error => console.error("Error playing move sound:", error));
    }
  };

  const playCompletionSound = () => {
    if (isSoundEffectsOn && completionSoundRef.current) {
      completionSoundRef.current.currentTime = 0;
      completionSoundRef.current.play().catch(error => console.error("Error playing completion sound:", error));
    }
  };

  const fadeOutBackgroundMusic = () => {
    if (backgroundMusicRef.current) {
      const fadeAudio = setInterval(() => {
        if (backgroundMusicRef.current && backgroundMusicRef.current.volume > 0.05) {
          backgroundMusicRef.current.volume -= 0.05;
        } else {
          if (backgroundMusicRef.current) {
            backgroundMusicRef.current.pause();
            backgroundMusicRef.current.currentTime = 0;
            backgroundMusicRef.current.volume = 0.5;
          }
          clearInterval(fadeAudio);
        }
      }, 200);
    }
  };

  const initializePuzzle = (size: number) => {
    let newPuzzle: PuzzleState = [];
    do {
      const numbers = Array.from({ length: size * size - 1 }, (_, i) => i + 1);
      numbers.push(null);
      shuffleArray(numbers);
      newPuzzle = [];
      for (let i = 0; i < size; i++) {
        newPuzzle.push(numbers.slice(i * size, (i + 1) * size));
      }
    } while (!isSolvable(newPuzzle, size));

    setPuzzle(newPuzzle);
    setMoves(0);
    setIsComplete(false);
    setGameStarted(false);
    setTime(0);
    setSessionStartTime(null);
    setCompletionCode('');
    updatePuzzleSize(size);
  };

  const updatePuzzleSize = (size: number) => {
    const maxSize = 300;
    const containerAspectRatio = window.innerWidth / window.innerHeight;
    const mediaAspectRatio = originalMediaSize.width / originalMediaSize.height;
    let newWidth, newHeight;

    if (mediaAspectRatio > containerAspectRatio) {
      newWidth = Math.min(maxSize, window.innerWidth * 0.8);
      newHeight = newWidth / mediaAspectRatio;
    } else {
      newHeight = Math.min(maxSize, window.innerHeight * 0.8);
      newWidth = newHeight * mediaAspectRatio;
    }

    setPuzzleSize({ width: newWidth, height: newHeight });
    setCellSize({ width: newWidth / size, height: newHeight / size });
    setAspectRatio(mediaAspectRatio);
  };

  const adaptAspectRatio = () => {
    updatePuzzleSize(gridSize);
  };

  const startGame = () => {
    if (imageUploaded) {
      setGameStarted(true);
      setShowSplashScreen(false);
      setSessionStartTime(Date.now());
      setMoves(0);
      setTime(0);
    }
  };

  const shufflePuzzle = () => {
    let newPuzzle: PuzzleState = [];
    do {
      const numbers = Array.from({ length: gridSize * gridSize - 1 }, (_, i) => i + 1);
      numbers.push(null);
      shuffleArray(numbers);
      newPuzzle = [];
      for (let i = 0; i < gridSize; i++) {
        newPuzzle.push(numbers.slice(i * gridSize, (i + 1) * gridSize));
      }
    } while (!isSolvable(newPuzzle, gridSize));

    setPuzzle(newPuzzle);
    if (!gameStarted) {
      setGameStarted(true);
      setMoves(0);
      setTime(0);
      setSessionStartTime(Date.now());
    }
  };

  const shuffleArray = (array: (number | null)[]) => {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  };

  const isSolvable = (puzzle: PuzzleState, size: number): boolean => {
    const flatPuzzle = puzzle.flat();
    let inversions = 0;
    let emptyTileRow = 0;

    for (let i = 0; i < flatPuzzle.length; i++) {
      if (flatPuzzle[i] === null) {
        emptyTileRow = Math.floor(i / size);
        continue;
      }
      for (let j = i + 1; j < flatPuzzle.length; j++) {
        if (flatPuzzle[j] !== null && flatPuzzle[i]! > flatPuzzle[j]!) {
          inversions++;
        }
      }
    }

    if (size % 2 === 1) {
      return inversions % 2 === 0;
    } else {
      return (inversions + emptyTileRow) % 2 === 1;
    }
  };

  const moveTile = (row: number, col: number) => {
    if (!gameStarted) return;

    const emptyCell = findEmptyCell();
    if (!emptyCell) return;

    const [emptyRow, emptyCol] = emptyCell;
    if (
      (Math.abs(row - emptyRow) === 1 && col === emptyCol) ||
      (Math.abs(col - emptyCol) === 1 && row === emptyRow)
    ) {
      const newPuzzle = puzzle.map(r => [...r]);
      [newPuzzle[row][col], newPuzzle[emptyRow][emptyCol]] = [newPuzzle[emptyRow][emptyCol], newPuzzle[row][col]];
      setPuzzle(newPuzzle);
      setMoves(moves + 1);
      checkCompletion(newPuzzle);
      playMoveSound();
    }
  };

  const findEmptyCell = (): [number, number] | null => {
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        if (puzzle[i][j] === null) {
          return [i, j];
        }
      }
    }
    return null;
  };

  const checkCompletion = (currentPuzzle: PuzzleState) => {
    const flatPuzzle = currentPuzzle.flat();
    const isCompleted = flatPuzzle.slice(0, -1).every((num, index) => num === index + 1) && flatPuzzle[gridSize * gridSize - 1] === null;
    if (isCompleted) {
      setIsComplete(true);
      if (sessionStartTime !== null) {
        const newCode = generateCompletionCode();
        setCompletionCode(newCode);
        updateHistory(newCode);
      }
      setShowCompletionModal(true);
      fadeOutBackgroundMusic();
      playCompletionSound();
    }
  };

  const generateCompletionCode = () => {
    return Math.floor(10000000 + Math.random() * 90000000).toString();
  };

  const handleMediaUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsUploading(true); // Added for loading indicator
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm'];
      if (!allowedTypes.includes(file.type)) {
        alert('不支持的文件类型。请上传 JPEG、PNG、GIF 图片或 MP4、WebM 视频。');
        setIsUploading(false); // Added for loading indicator
        return;
      }

      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        alert('文件太大。请上传小于 10MB 的文件。');
        setIsUploading(false); // Added for loading indicator
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const result = e.target?.result as string;
          setBackgroundMedia(result);
          setIsVideo(file.type.startsWith('video/'));

          if (file.type.startsWith('image/')) {
            const img = new Image();
            img.onload = () => {
              setOriginalMediaSize({ width: img.width, height: img.height });
              updatePuzzleSize(gridSize);
              initializePuzzle(gridSize);
              setShowSplashScreen(false);
              setImageUploaded(true);
              setGameStarted(false);
              setIsUploading(false); // Added for loading indicator
            };
            img.onerror = (error) => {
              console.error('Error loading image:', error);
              alert('图片加载失败，请尝试其他图片。');
              setIsUploading(false); // Added for loading indicator
            };
            img.src = result;
          } else if (file.type.startsWith('video/')) {
            const video = document.createElement('video');
            video.onloadedmetadata = () => {
              setOriginalMediaSize({ width: video.videoWidth, height: video.videoHeight });
              updatePuzzleSize(gridSize);
              initializePuzzle(gridSize);
              setShowSplashScreen(false);
              setImageUploaded(true);
              setGameStarted(false);
              setIsUploading(false); // Added for loading indicator
            };
            video.onerror = (error) => {
              console.error('Error loading video:', error);
              alert('视频加载失败，请尝试其他视频。');
              setIsUploading(false); // Added for loading indicator
            };
            video.src = result;
          }
        } catch (error) {
          console.error('Error processing file:', error);
          alert('文件处理失败，请尝试其他文件。');
          setIsUploading(false); // Added for loading indicator
        }
      };
      reader.onerror = (error) => {
        console.error('Error reading file:', error);
        alert('文件读取失败，请重试。');
        setIsUploading(false); // Added for loading indicator
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBackgroundImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPageBackground(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const triggerBgFileInput = () => {
    bgFileInputRef.current?.click();
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const switchTo4x4Mode = () => {
    setGridSize(4);
    setShowCompletionModal(false);
    initializePuzzle(4);
    loadHistory();
  };

  const switchTo3x3Mode = () => {
    setGridSize(3);
    setShowCompletionModal(false);
    initializePuzzle(3);
    loadHistory();
  };

  const loadHistory = () => {
    const savedHistory3x3 = localStorage.getItem('puzzleHistory3x3');
    const savedHistory4x4 = localStorage.getItem('puzzleHistory4x4');
    if (savedHistory3x3) {
      setHistory3x3(JSON.parse(savedHistory3x3));
    }
    if (savedHistory4x4) {
      setHistory4x4(JSON.parse(savedHistory4x4));
    }
  };

  const updateHistory = (code: string) => {
    const newEntry: HistoryEntry = { time, moves, date: new Date().toLocaleString(), code };
    const historyKey = gridSize === 3 ? 'puzzleHistory3x3' : 'puzzleHistory4x4';
    const currentHistory = gridSize === 3 ? history3x3 : history4x4;
    const setHistoryFunction = gridSize === 3 ? setHistory3x3 : setHistory4x4;

    const updatedHistory = [...currentHistory, newEntry].sort((a, b) => {
      if (a.time !== b.time) {
        return a.time - b.time;
      }
      return a.moves - b.moves;
    }).slice(0, 5);

    setHistoryFunction(updatedHistory);
    localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&display=swap');
        body {
          font-family: 'Ma Shan Zheng', cursive;
        }
      `}</style>
      <div 
        className="flex flex-col items-center justify-center min-h-screen bg-cover bg-center relative"
        style={{
          backgroundImage: `url(${pageBackground})`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover'
        }}
      >
        {gameStarted && (
          <div className="absolute inset-0 bg-black bg-opacity-50 z-10"></div>
        )}
        {showSplashScreen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          >
            <div className="text-center p-8 rounded-lg shadow-xl">
              <motion.h1
                initial={{ opacity: 0 }}
                animate={{ opacity: textVisible ? 1 : 0 }}
                transition={{ duration: 2 }}
                className="text-4xl sm:text-6xl font-bold text-white mb-8 drop-shadow-lg"
              >
                欢迎来到字灵汉字世界
              </motion.h1>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: textVisible ? 1 : 0 }}
                transition={{ duration: 2, delay: 1 }}
              >
                <Button
                  onClick={triggerFileInput}
                  size="lg"
                  className="text-2xl px-8 py-4"
                >
                  <ImageIcon className="mr-2 h-6 w-6" />
                  上传拼图图片/视频/动图
                </Button>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <div className={`relative z-20 w-full max-w-6xl flex flex-col lg:flex-row items-start justify-center p-4 transition-all duration-300 ${gameStarted ? 'scale-150' : ''}`}>
            <div className="bg-white bg-opacity-90 p-4 sm:p-8 rounded-lg shadow-lg mb-8 lg:mb-0 lg:mr-8 w-full lg:w-auto">
              <h1 className="text-3xl sm:text-4xl font-bold mb-4 sm:mb-8 text-black text-center lg:text-left">字灵汉字结构拼图世界</h1>
              <div className="flex justify-between mb-4">
                <div className="text-lg sm:text-xl text-black">移动次数: {moves}</div>
                <div className={`text-lg sm:text-xl ${gameStarted ? 'text-red-500' : 'text-black'} flex items-center`}>
                  <Clock className="mr-2" /> {formatTime(time)}
                </div>
              </div>
              <div 
                className="grid gap-1 p-2 bg-gray-200 rounded-lg mx-auto"
                style={{
                  width: `${puzzleSize.width}px`,
                  height: `${puzzleSize.height}px`,
                  gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                  gridTemplateRows: `repeat(${gridSize}, 1fr)`,
                  maxWidth: '100%',
                  maxHeight: '70vh',
                }}
              >
                {puzzle.flat().map((num, index) => (
                  <motion.button
                    key={num ?? -1}
                    className={`flex items-center justify-center rounded-md text-2xl sm:text-3xl font-bold cursor-pointer overflow-hidden
                                ${num ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}
                    style={{
                      width: `${cellSize.width}px`,
                      height: `${cellSize.height}px`,
                      maxWidth: '100%',
                      maxHeight: '100%',
                    }}
                    onClick={() => moveTile(Math.floor(index / gridSize), index % gridSize)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        moveTile(Math.floor(index / gridSize), index % gridSize);
                      }
                    }}
                    layout
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    aria-label={num ? `Tile ${num}` : 'Empty tile'}
                  >
                    {isVideo && backgroundMedia && num ? (
                      <video
                        src={backgroundMedia}
                        style={{
                          width: `${puzzleSize.width}px`,
                          height: `${puzzleSize.height}px`,
                          objectFit: 'cover',
                          objectPosition: `${-((num - 1) % gridSize) * cellSize.width}px ${-Math.floor((num - 1) / gridSize) * cellSize.height}px`,
                        }}
                        muted
                        loop
                        playsInline
                        autoPlay
                      />
                    ) : backgroundMedia && num ? (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          backgroundImage: `url(${backgroundMedia})`,
                          backgroundSize: `${puzzleSize.width}px ${puzzleSize.height}px`,
                          backgroundPosition: `${-((num - 1) % gridSize) * cellSize.width}px ${-Math.floor((num - 1) / gridSize) * cellSize.height}px`,
                        }}
                      />
                    ) : (
                      num
                    )}
                    {!num && <span className="sr-only">Empty tile</span>}
                  </motion.button>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-8">
                <Button onClick={triggerFileInput} variant="outline">
                  更换拼图图片或视频
                </Button>
                {!gameStarted ? (
                  <Button onClick={startGame} disabled={!imageUploaded}>
                    开始游戏
                  </Button>
                ) : (
                  <Button onClick={() => initializePuzzle(gridSize)}>
                    重新开始
                  </Button>
                )}
                <Button onClick={shufflePuzzle} variant="secondary" disabled={!imageUploaded}>
                  打乱拼图
                </Button>
                {gridSize === 4 ? (
                  <Button onClick={switchTo3x3Mode} variant="secondary">
                    返回3x3模式
                  </Button>
                ) : (
                  <Button onClick={switchTo4x4Mode} variant="secondary">
                    切换到4x4模式
                  </Button>
                )}
                <Button onClick={adaptAspectRatio} variant="outline">
                  <Maximize className="mr-2 h-4 w-4" />
                  适配比例
                </Button>
              </div>
              <div className="flex justify-between items-center mt-4">
                <div className="flex items-center">
                  <Switch
                    id="music-toggle"
                    checked={isMusicOn}
                    onCheckedChange={setIsMusicOn}
                  />
                  <Label htmlFor="music-toggle" className="ml-2">
                    {isMusicOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                    背景音乐
                  </Label>
                </div>
                <div className="flex items-center">
                  <Switch
                    id="sound-effects-toggle"
                    checked={isSoundEffectsOn}
                    onCheckedChange={setIsSoundEffectsOn}
                  />
                  <Label htmlFor="sound-effects-toggle" className="ml-2">
                    音效
                  </Label>
                </div>
              </div>
            </div>
            <div className="bg-white bg-opacity-90 p-4 sm:p-8 rounded-lg shadow-lg w-full lg:w-auto">
              <h2 className="text-2xl sm:text-3xl font-bold mb-4">历史用时排名</h2>
              <div className="overflow-x-auto">
                <h3 className="text-xl font-bold mb-2">3x3 模式</h3>
                <table className="w-full mb-4">
                  <thead>
                    <tr>
                      <th className="text-left">排名</th>
                      <th className="text-left">时间</th>
                      <th className="text-left">步数</th>
                      <th className="text-left">日期</th>
                      <th className="text-left">编号</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history3x3.map((entry, index) => (
                      <tr key={index}>
                        <td>{index + 1}</td>
                        <td>{formatTime(entry.time)}</td>
                        <td>{entry.moves}</td>
                        <td>{entry.date}</td>
                        <td>{entry.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h3 className="text-xl font-bold mb-2">4x4 模式</h3>
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left">排名</th>
                      <th className="text-left">时间</th>
                      <th className="text-left">步数</th>
                      <th className="text-left">日期</th>
                      <th className="text-left">编号</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history4x4.map((entry, index) => (
                      <tr key={index}>
                        <td>{index + 1}</td>
                        <td>{formatTime(entry.time)}</td>
                        <td>{entry.moves}</td>
                        <td>{entry.date}</td>
                        <td>{entry.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        <Button
          onClick={triggerBgFileInput}
          variant="outline"
          className="fixed left-4 bottom-4 z-20"
        >
          <ImageIcon className="mr-2 h-4 w-4" /> 上传背景图片
        </Button>
        <input 
          type="file" 
          ref={fileInputRef}
          className="hidden" 
          accept="image/*,video/*" 
          onChange={handleMediaUpload}
          aria-label="Upload puzzle image or video"
        />
        <input 
          type="file" 
          ref={bgFileInputRef}
          className="hidden" 
          accept="image/*" 
          onChange={handleBackgroundImageUpload}
          aria-label="Upload background image"
        />
        <AnimatePresence>
          {showCompletionModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            >
              <div className={`bg-white p-4 sm:p-8 rounded-lg shadow-xl ${isFullscreen ? 'w-full h-full' : 'max-w-4xl w-full m-4'}`}>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl sm:text-2xl font-bold">祝贺成功通关！</h2>
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                      className="mr-2"
                    >
                      {isFullscreen ? <Minimize2 className="h-6 w-6" /> : <Maximize2 className="h-6 w-6" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowCompletionModal(false)}
                      aria-label="Close completion modal"
                    >
                      <X className="h-6 w-6" />
                    </Button>
                  </div>
                </div>
                <div className={`${isFullscreen ? 'h-[calc(100vh-200px)]' : 'h-[60vh]'} flex items-center justify-center mb-4`}>
                  {isVideo ? (
                    <video
                      ref={videoRef}
                      src={backgroundMedia || ''}
                      className="max-w-full max-h-full object-contain"
                      controls
                      autoPlay
                      loop
                      playsInline
                    />
                  ) : (
                    <img
                      src={backgroundMedia || ''}
                      alt="Completed puzzle"
                      className="max-w-full max-h-full object-contain"
                    />
                  )}
                </div>
                <div className="text-center mb-4">
                  <p className="text-base sm:text-lg">
                    你用了 {formatTime(time)} 和 {moves} 步完成了{gridSize}x{gridSize}拼图！
                  </p>
                  {completionCode && (
                    <p className="text-lg sm:text-xl font-bold mt-2">
                      <Tag className="inline-block mr-2" />
                      专属编号: {completionCode}
                    </p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button onClick={() => setShowCompletionModal(false)} className="w-full">
                    关闭
                  </Button>
                  {gridSize === 3 && (
                    <Button onClick={switchTo4x4Mode} className="w-full" variant="secondary">
                      挑战4x4模式
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {isUploading && ( // Added loading indicator
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-4 rounded-lg shadow-lg">
              <p className="text-lg font-bold">正在上传文件，请稍候...</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}