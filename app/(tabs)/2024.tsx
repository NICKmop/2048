import React, { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const GRID_SIZE = 4;
const TILE_SIZE = Math.floor(Dimensions.get('window').width / (GRID_SIZE + 1));
const TILE_MARGIN = 8;
const BOARD_WIDTH = TILE_SIZE * GRID_SIZE + TILE_MARGIN * (GRID_SIZE + 1);

// 타일 색상 매핑 (2, 4, 8, ... 에 따라 다른 색상)
const TILE_COLORS = {
  0: '#cdc1b4', // 빈 타일
  2: '#eee4da',
  4: '#ede0c8',
  8: '#f2b179',
  16: '#f59563',
  32: '#f67c5f',
  64: '#f65e3b',
  128: '#edcf72',
  256: '#edcc61',
  512: '#edc850',
  1024: '#edc53f',
  2048: '#edc22e',
};

// =======================================================
// 1. 초기 게임 보드 생성 및 타일 추가 로직
// =======================================================
const initializeBoard = () => {
  const board = Array(GRID_SIZE)
    .fill(0)
    .map(() => Array(GRID_SIZE).fill(0));
  addRandomTile(board);
  addRandomTile(board);
  return board;
};

const addRandomTile = (board: any ) => {
  const emptyCells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] === 0) {
        emptyCells.push({ r, c });
      }
    }
  }

  if (emptyCells.length > 0) {
    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    board[randomCell.r][randomCell.c] = Math.random() < 0.9 ? 2 : 4; // 90% 확률로 2, 10% 확률로 4
    return true;
  }
  return false; // 빈 공간이 없음
};

// =======================================================
// 2. 스와이프 로직 (가장 핵심적인 부분)
// =======================================================

// 왼쪽으로 밀기 (다른 방향은 이를 활용하여 변환)
const slideRowLeft = (row: any) => {
  // 0이 아닌 타일만 추출
  let newRow = row.filter((tile: any) => tile !== 0);
  // 합치기 로직
  for (let i = 0; i < newRow.length - 1; i++) {
    if (newRow[i] === newRow[i + 1]) {
      newRow[i] *= 2;
      newRow.splice(i + 1, 1); // 합쳐진 타일 제거
      // 점수 추가 로직이 여기에 들어갈 수 있습니다.
    }
  }
  // 다시 0으로 채우기
  while (newRow.length < GRID_SIZE) {
    newRow.push(0);
  }
  return newRow;
};

// 보드를 특정 방향으로 회전시켜 slideRowLeft 함수를 재활용합니다.
const rotateBoard = (board: any) => {
  const newBoard = Array(GRID_SIZE)
    .fill(0)
    .map(() => Array(GRID_SIZE).fill(0));
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      newBoard[c][GRID_SIZE - 1 - r] = board[r][c];
    }
  }
  return newBoard;
};

const operateBoard = (board: any, direction: any) => {
  let newBoard = board.map((row: any) => [...row]); // 보드 복사
  let moved = false;

  // 방향에 따라 보드를 회전시켜 왼쪽으로 미는 로직을 적용
  let originalBoardForComparison = board.map((row: any) => [...row]); // 변경 전 보드 복사

  switch (direction) {
    case 'LEFT':
      for (let r = 0; r < GRID_SIZE; r++) {
        const newRow = slideRowLeft(newBoard[r]);
        if (JSON.stringify(newBoard[r]) !== JSON.stringify(newRow)) {
            moved = true;
        }
        newBoard[r] = newRow;
      }
      break;
    case 'RIGHT':
      for (let r = 0; r < GRID_SIZE; r++) {
        const reversedRow = newBoard[r].reverse();
        const newRow = slideRowLeft(reversedRow).reverse();
        if (JSON.stringify(newBoard[r].reverse()) !== JSON.stringify(newRow.reverse())) {
            moved = true;
        }
        newBoard[r] = newRow;
      }
      break;
    case 'UP':
      // 보드를 왼쪽으로 회전하고 슬라이드, 다시 원래대로 회전
      let rotatedUp = rotateBoard(newBoard);
      rotatedUp = rotateBoard(rotatedUp); // 두 번 회전하여 UP 방향으로 만들고
      rotatedUp = rotateBoard(rotatedUp); // 세 번 회전하여 LEFT 방향으로 만듦
      let tempBoardUp = rotatedUp.map(row => [...row]); // 비교용 복사
      for (let r = 0; r < GRID_SIZE; r++) {
        const newRow = slideRowLeft(rotatedUp[r]);
        if (JSON.stringify(rotatedUp[r]) !== JSON.stringify(newRow)) {
            moved = true;
        }
        rotatedUp[r] = newRow;
      }
      newBoard = rotateBoard(rotateBoard(rotateBoard(rotatedUp))); // 원래대로 회전
      break;
    case 'DOWN':
      // 보드를 오른쪽으로 회전하고 슬라이드, 다시 원래대로 회전
      let rotatedDown = rotateBoard(newBoard); // 한번 회전하여 DOWN 방향으로 만들고
      let tempBoardDown = rotatedDown.map(row => [...row]); // 비교용 복사
      for (let r = 0; r < GRID_SIZE; r++) {
        const newRow = slideRowLeft(rotatedDown[r]);
        if (JSON.stringify(rotatedDown[r]) !== JSON.stringify(newRow)) {
            moved = true;
        }
        rotatedDown[r] = newRow;
      }
      newBoard = rotateBoard(rotateBoard(rotateBoard(rotatedDown))); // 원래대로 회전
      break;
  }

  // 이동이 있었으면 새로운 타일 추가
  if (moved) {
    addRandomTile(newBoard);
  }

  return { newBoard, moved };
};


// =======================================================
// 3. 게임 오버 체크
// =======================================================
const checkGameOver = (board: any) => {
  // 빈 공간이 있으면 게임 오버 아님
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] === 0) {
        return false;
      }
    }
  }

  // 합칠 수 있는 타일이 있는지 확인
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const current = board[r][c];
      // 가로 체크
      if (c < GRID_SIZE - 1 && current === board[r][c + 1]) {
        return false;
      }
      // 세로 체크
      if (r < GRID_SIZE - 1 && current === board[r + 1][c]) {
        return false;
      }
    }
  }
  return true;
};


// =======================================================
// React Native 컴포넌트
// =======================================================
export default function App() {
  const [board, setBoard] = useState(initializeBoard);
  const [score, setScore] = useState(0);

  // PanResponder를 이용한 스와이프 감지
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderRelease: (evt, gestureState) => {
      const { dx, dy } = gestureState;
      const sensitivity = 50; // 스와이프로 인식할 최소 이동 거리

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > sensitivity) {
        // 가로 스와이프
        if (dx > 0) {
          handleSwipe('RIGHT');
        } else {
          handleSwipe('LEFT');
        }
      } else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > sensitivity) {
        // 세로 스와이프
        if (dy > 0) {
          handleSwipe('DOWN');
        } else {
          handleSwipe('UP');
        }
      }
    },
  });

  const handleSwipe = (direction: any) => {
    const { newBoard, moved } = operateBoard(board, direction);
    if (moved) {
      setBoard(newBoard);
      // 점수 업데이트 로직이 필요하다면 이곳에서 처리
      // 예를 들어, 합쳐진 타일의 값을 더하는 방식으로 구현
    }
  };

  // 보드가 변경될 때마다 게임 오버 체크
  useEffect(() => {
    if (checkGameOver(board)) {
      Alert.alert('Game Over!', '더 이상 이동할 수 없습니다.', [{ text: '새 게임', onPress: startNewGame }]);
    }
  }, [board]);

  const startNewGame = () => {
    setBoard(initializeBoard());
    setScore(0);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>2048 Game</Text>
      <Text style={styles.score}>Score: {score}</Text>
      <View style={styles.boardContainer} {...panResponder.panHandlers}>
        {board.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((tileValue, colIndex) => (
              <View
                key={`${rowIndex}-${colIndex}`}
                style={[
                  styles.tile,
                  { backgroundColor: TILE_COLORS[0] || TILE_COLORS[0] }, // 빈 타일 또는 값에 따른 색상
                ]}
              >
                <Text style={styles.tileText}>{tileValue !== 0 ? tileValue : ''}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.instructions}>Swipe to move the tiles!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fbf8ef',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#776e65',
    marginBottom: 20,
  },
  score: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#776e65',
    marginBottom: 20,
  },
  boardContainer: {
    width: BOARD_WIDTH,
    height: BOARD_WIDTH,
    backgroundColor: '#bbada0',
    borderRadius: 6,
    padding: TILE_MARGIN,
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
    margin: TILE_MARGIN / 2, // 타일 간 간격 조정
  },
  tileText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#776e65',
  },
  instructions: {
    fontSize: 18,
    marginTop: 20,
    color: '#776e65',
  },
});