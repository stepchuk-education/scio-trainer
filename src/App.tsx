import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './app/session'
import Layout from './app/Layout'
import Login from './pages/Login'
import NameGate from './pages/NameGate'
import NewPassword from './pages/NewPassword'
import Today from './pages/student/Today'
import Words from './pages/student/Words'
import Study from './pages/student/Study'
import Play from './pages/student/Play'
import MatchGame from './pages/student/games/MatchGame'
import SpeedRound from './pages/student/games/SpeedRound'
import TypeIt from './pages/student/games/TypeIt'
import AddWord from './pages/student/AddWord'
import Rules from './pages/student/Rules'
import Train, { TrainCategory } from './pages/student/train/Train'
import WfTheory from './pages/student/train/WfTheory'
import SecretPage from './pages/student/train/SecretPage'
import TrapsPage from './pages/student/train/TrapsPage'
import GuidePage from './pages/student/GuidePage'
import HowWords from './pages/student/HowWords'
import PullUp from './pages/student/PullUp'
import WeekReview from './pages/student/WeekReview'
import GrammarTopic from './pages/student/train/GrammarTopic'
import Review from './pages/student/train/Review'
import Builder from './pages/student/train/Builder'
import Sorter from './pages/student/train/Sorter'
import WordSnow from './pages/student/games/WordSnow'
import SuffixShuffle from './pages/student/games/SuffixShuffle'
import RadioStatic from './pages/student/games/RadioStatic'
import Workout from './pages/student/Workout'
import { WfRoute, GrammarPracticeRoute, DrillRoute, ReviewRoute, ItemRoute, Top10Route, WfExamRoute, BetRoute, ClockRoute, MixRoute } from './pages/student/train/routes'
import ContentEditor from './pages/teacher/ContentEditor'
import MockTest from './pages/student/train/MockTest'
import PdfTest from './pages/student/train/PdfTest'
import Settings from './pages/Settings'
import TeacherHome from './pages/teacher/TeacherHome'
import StudentPreview from './pages/teacher/StudentPreview'
import StudentDetail from './pages/teacher/StudentDetail'

export default function App() {
  const { cloud, loading, session, profile, recovery } = useSession()

  if (loading) return <Splash />
  if (cloud && !session) return <Login />
  if (recovery) return <NewPassword />
  if (!profile) return <Splash />
  if (!profile.name) return <NameGate />

  if (profile.role === 'teacher') {
    return (
      <Layout role="teacher">
        <Routes>
          <Route path="/" element={<TeacherHome />} />
          <Route path="/s/:id" element={<StudentDetail />} />
          <Route path="/s/:id/view" element={<StudentPreview />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/content" element={<ContentEditor />} />
          <Route path="/train/item/:id" element={<ItemRoute />} />
          {/* preview of the student side: same screens, nothing is saved */}
          <Route path="/today" element={<Today />} />
          {studentRoutes}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    )
  }

  return (
    <Layout role="student">
      <Routes>
        <Route path="/" element={<Today />} />
        {studentRoutes}
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

const studentRoutes = (
  <>
    <Route path="/words" element={<Words />} />
    <Route path="/words/how" element={<HowWords />} />
    <Route path="/pullup" element={<PullUp />} />
    <Route path="/review-week" element={<WeekReview />} />
    <Route path="/study" element={<Study />} />
    <Route path="/play" element={<Play />} />
    <Route path="/play/match" element={<MatchGame />} />
    <Route path="/play/speed" element={<SpeedRound />} />
    <Route path="/play/type" element={<TypeIt />} />
    <Route path="/play/snow" element={<WordSnow />} />
    <Route path="/play/shuffle" element={<SuffixShuffle />} />
    <Route path="/play/radio" element={<RadioStatic />} />
    <Route path="/workout" element={<Workout />} />
    <Route path="/add" element={<AddWord />} />
    <Route path="/rules" element={<Rules />} />
    <Route path="/train" element={<Train />} />
    <Route path="/train/c/:cat" element={<TrainCategory />} />
    <Route path="/train/theory/:group" element={<WfTheory />} />
    <Route path="/train/secret/:id" element={<SecretPage />} />
    <Route path="/train/traps" element={<TrapsPage />} />
    <Route path="/guide" element={<GuidePage />} />
    <Route path="/train/wf" element={<WfRoute />} />
    <Route path="/train/builder" element={<Builder />} />
    <Route path="/train/sorter" element={<Sorter />} />
    <Route path="/train/grammar/:id" element={<GrammarTopic />} />
    <Route path="/train/grammar/:id/practice" element={<GrammarPracticeRoute />} />
    <Route path="/train/drill/:type" element={<DrillRoute />} />
    <Route path="/train/review" element={<Review />} />
    <Route path="/train/review/go" element={<ReviewRoute />} />
    <Route path="/train/top10" element={<Top10Route />} />
    <Route path="/train/wf-exam" element={<WfExamRoute />} />
    <Route path="/train/bet" element={<BetRoute />} />
    <Route path="/train/clock" element={<ClockRoute />} />
    <Route path="/train/mix" element={<MixRoute />} />
    <Route path="/train/mock/:exam" element={<MockTest />} />
    <Route path="/train/pdf/:id" element={<PdfTest />} />
  </>
)

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="h-display text-5xl">SCIO<span className="text-orange">.</span></div>
    </div>
  )
}
