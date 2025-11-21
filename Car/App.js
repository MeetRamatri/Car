import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, StatusBar, TouchableOpacity, Image } from 'react-native';
import { Accelerometer } from 'expo-sensors';
const { width, height } = Dimensions.get('window');
const LANE_WIDTH = width * 0.9;
const CAR_WIDTH = 60;
const CAR_HEIGHT = 100;
const PLAYER_BOTTOM_OFFSET = 80;
const PLAYER_Y = height - CAR_HEIGHT - PLAYER_BOTTOM_OFFSET;
const BASE_ENEMY_SPEED = 4;
const GAME_TICK_MS = 16; 

const checkCollision = (rect1, rect2, width, height) => {
  return (
    rect1.x < rect2.x + width &&
    rect1.x + width > rect2.x &&
    rect1.y < rect2.y + height &&
    rect1.y + height > rect2.y
  );
};
export default function App() {
  const [isGameActive, setIsGameActive] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [playerX, setPlayerX] = useState(LANE_WIDTH / 2 - CAR_WIDTH / 2);
  const playerXRef = useRef(playerX); 
  const [enemyY, setEnemyY] = useState(-CAR_HEIGHT);
  const [enemyX, setEnemyX] = useState(LANE_WIDTH / 2 - CAR_WIDTH / 2);
  const [enemySpeed, setEnemySpeed] = useState(BASE_ENEMY_SPEED);
  const gameLoopRef = useRef(null);
  useEffect(() => {
    playerXRef.current = playerX;
  }, [playerX]);
  const createNewEnemy = useCallback(() => {
    const newX = Math.random() * (LANE_WIDTH - CAR_WIDTH);
    setEnemyX(newX);
    setEnemyY(-CAR_HEIGHT);
    setEnemySpeed(BASE_ENEMY_SPEED + Math.floor(score / 5));
  }, [score]);
  const gameOver = useCallback(() => {
    setIsGameActive(false);
    clearInterval(gameLoopRef.current);
    if (score > highScore) {
      setHighScore(score);
    }
  }, [score, highScore]);
  const resetGame = () => {
    setScore(0);
    setPlayerX(LANE_WIDTH / 2 - CAR_WIDTH / 2);
    createNewEnemy();
    setIsGameActive(true);
  };

  useEffect(() => {
    if (!isGameActive) return;

    Accelerometer.setUpdateInterval(50);
    const subscription = Accelerometer.addListener(({ x }) => {

      setPlayerX((prevX) => {
        let newX = prevX + x * -30;
        if (newX < 0) newX = 0;
        if (newX > LANE_WIDTH - CAR_WIDTH) newX = LANE_WIDTH - CAR_WIDTH;
        return newX;
      });
    });
    return () => subscription.remove();
  }, [isGameActive]);
  useEffect(() => {
    if (!isGameActive) return;
    gameLoopRef.current = setInterval(() => {
      setEnemyY((prevY) => {
        const newY = prevY + enemySpeed;
        const playerRect = { x: playerXRef.current, y: PLAYER_Y };
        const enemyRect = { x: enemyX, y: newY };
        if (checkCollision(playerRect, enemyRect, CAR_WIDTH, CAR_HEIGHT)) {
          gameOver();
          return newY; 
        }
        if (newY > height) {
          setScore((s) => s + 1);
          createNewEnemy();
          return -CAR_HEIGHT; 
        }
        return newY;
      });
    }, GAME_TICK_MS);
    return () => clearInterval(gameLoopRef.current);
  }, [isGameActive, enemyX, enemySpeed, createNewEnemy, gameOver]);
  const PlayerCar = (
    <View
      style={[
        styles.car,
        styles.playerCar,
        {
          left: playerX,
          bottom: PLAYER_BOTTOM_OFFSET,
        },
      ]}
    >
      <Text style={styles.carText}>🚙</Text>
    </View>
  );

  const EnemyCar = (
    <View
      style={[
        styles.car,
        styles.enemyCar,
        {
          left: enemyX,
          top: enemyY,
        },
      ]}
    >
      <Text style={styles.carText}>🚌</Text>
    </View>
  );

  const ScoreBoard = (
    <View style={styles.scoreBoard}>
      <Text style={styles.scoreText}>SCORE: {score}</Text>
      <Text style={styles.scoreText}>HIGH: {highScore}</Text>
    </View>
  );

  const StartButton = (
    <TouchableOpacity style={styles.startButton} onPress={resetGame}>
      <Text style={styles.startButtonText}>
        {isGameActive ? 'PAUSED' : (score > 0 ? 'PLAY AGAIN' : 'START GAME')}
      </Text>
      {!isGameActive && score > 0 && <Text style={styles.startButtonTextSmall}>Score: {score}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.outerContainer}>
      <StatusBar hidden />
      
      {ScoreBoard}

      <View style={styles.roadLane}>
        {isGameActive && EnemyCar}
        {isGameActive && PlayerCar}
      </View>
      {!isGameActive && StartButton}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#353535',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadLane: {
    width: LANE_WIDTH,
    height: height,
    backgroundColor: '#666', 
    position: 'absolute',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderColor: '#444',
  },
  car: {
    position: 'absolute',
    width: CAR_WIDTH,
    height: CAR_HEIGHT,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  playerCar: {
    backgroundColor: '#007bff', 
    borderWidth: 2,
    borderColor: '#fff',
  },
  enemyCar: {
    backgroundColor: '#dc3545',
    borderWidth: 2,
    borderColor: '#fff',
  },
  carText: {
    fontSize: CAR_WIDTH * 0.7,
  },
  carImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  scoreBoard: {
    position: 'absolute',
    top: 30,
    zIndex: 10,
    width: LANE_WIDTH,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  scoreText: {
    color: '#ffc107',
    fontSize: 24,
    fontWeight: '900',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  startButton: {
    position: 'absolute',
    top: height / 2 - 50,
    paddingVertical: 15,
    paddingHorizontal: 40,
    backgroundColor: '#28a745', 
    borderRadius: 15,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  startButtonTextSmall: {
    color: '#fff',
    fontSize: 18,
    marginTop: 5,
  }
});
